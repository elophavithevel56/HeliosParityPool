// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import { FHE, euint8, euint64, externalEuint8 } from "@fhevm/solidity/lib/FHE.sol";
import { ZamaEthereumConfig } from "@fhevm/solidity/config/ZamaConfig.sol";
import { AutomationCompatibleInterface } from "@chainlink/contracts/src/v0.8/automation/interfaces/AutomationCompatibleInterface.sol";
import { AggregatorV3Interface } from "@chainlink/contracts/src/v0.8/interfaces/AggregatorV3Interface.sol";
import { Ownable } from "@openzeppelin/contracts/access/Ownable.sol";
import { ReentrancyGuard } from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract HeliosParityPool is ZamaEthereumConfig, AutomationCompatibleInterface, Ownable, ReentrancyGuard {
    enum Direction {
        Down,
        Up
    }

    struct AssetConfig {
        bool exists;
        bool active;
        address feed;
        uint256 entryFee;
        uint256 feeBps;
        uint256 interval;
        uint256 latestRound;
    }

    struct Round {
        bool initialized;
        uint256 startTime;
        uint256 lockTime;
        uint256 settleTime;
        uint256 entryFee;
        uint256 prizePool;
        uint256 distributablePool;
        uint256 openPrice;
        uint256 closePrice;
        uint8 winningSide;
        bool settled;
        bool exposureReady;
        bool pushAll;
        uint256 winnerCount;
        uint256 totalEntries;
        uint256 claimedCount;
        bool feeProcessed;
        euint64 upCountEnc;
        euint64 downCountEnc;
        bytes32 upExposureHandle;
        bytes32 downExposureHandle;
        uint64 revealedUp;
        uint64 revealedDown;
        address[] players;
    }

    struct Entry {
        bool exists;
        bool claimed;
        uint256 stake;
        bool decryptable;
        bool revealed;
        uint8 revealedChoice;
        bytes32 decryptHandle;
        euint8 choiceCipher;
    }

    struct PlayerBetRef {
        bytes32 assetId;
        uint256 roundIndex;
    }

    struct PlayerBetView {
        bytes32 assetId;
        uint256 roundIndex;
        bool exists;
        bool claimed;
        uint256 stake;
        bool settled;
        bool pushAll;
        bool exposureReady;
        uint8 winningSide;
        uint256 entryFee;
        uint256 prizePool;
        uint256 distributablePool;
        uint256 winnerCount;
        uint256 openPrice;
        uint256 closePrice;
        uint256 lockTime;
    }

    struct RoundView {
        bool initialized;
        uint256 startTime;
        uint256 lockTime;
        uint256 settleTime;
        uint256 entryFee;
        uint256 prizePool;
        uint256 distributablePool;
        uint256 openPrice;
        uint256 closePrice;
        uint8 winningSide;
        bool settled;
        bool exposureReady;
        bool pushAll;
        uint256 winnerCount;
        uint256 totalEntries;
    }

    mapping(bytes32 => AssetConfig) private assets;
    mapping(bytes32 => mapping(uint256 => Round)) private rounds;
    mapping(bytes32 => mapping(uint256 => mapping(address => Entry))) private entries;
    mapping(address => PlayerBetRef[]) private playerHistory;
    mapping(bytes32 => uint256) private lastFinishedRoundIndex;
    mapping(bytes32 => bool) private hasFinishedRounds;
    bytes32[] private assetCatalog;

    uint256 public constant BASIS_POINTS = 10_000;
    uint256 public constant MIN_ENTRY_FEE = 0.0005 ether;
    uint256 public constant MIN_INTERVAL = 1 hours;
    uint256 public constant LOCK_BUFFER = 30 seconds;
    uint8 private constant ENCRYPTED_CHOICE = 2;
    uint256 public feeBps = 300;
    address public feeRecipient;

    event AssetRegistered(bytes32 indexed assetId, address indexed feed, uint256 entryFee, uint256 feeBps, uint256 interval);
    event AssetUpdated(bytes32 indexed assetId, uint256 entryFee, uint256 feeBps, uint256 interval, bool active);
    event RoundSeeded(bytes32 indexed assetId, uint256 indexed roundIndex, uint256 startTime, uint256 lockTime, uint256 settleTime, uint256 openPrice);
    event EntrySubmitted(bytes32 indexed assetId, uint256 indexed roundIndex, address indexed player, uint8 side);
    event RoundSettled(bytes32 indexed assetId, uint256 indexed roundIndex, uint256 openPrice, uint256 closePrice, uint8 winningSide);
    event ExposureRequested(bytes32 indexed assetId, uint256 indexed roundIndex, bytes32 upHandle, bytes32 downHandle);
    event ExposureSubmitted(bytes32 indexed assetId, uint256 indexed roundIndex, uint64 upVotes, uint64 downVotes, uint256 winnerCount);
    event PrizeClaimed(bytes32 indexed assetId, uint256 indexed roundIndex, address indexed player, uint256 amount);
    event RefundClaimed(bytes32 indexed assetId, uint256 indexed roundIndex, address indexed player, uint256 amount);
    event EntryDecryptable(bytes32 indexed assetId, uint256 indexed roundIndex, address indexed player, bytes32 handle);
    event FeeUpdated(address indexed oldRecipient, address indexed newRecipient, uint256 feeBps);

    error AssetExists();
    error AssetMissing();
    error AssetInactive();
    error InvalidConfig();
    error InvalidRange();
    error RoundMissing();
    error RoundNotOpen();
    error AlreadyEntered();
    error EntryMissing();
    error NotSettled();
    error NotWinner();
    error AlreadyClaimed();
    error NotRefundable();
    error AlreadySettled();
    error ExposurePending();
    error AlreadyExposureReady();
    error AlreadyDecryptable();
    error RevealPending();
    error SettlementPending();
    error FeeTransferFailed();

    constructor(address initialFeeRecipient) Ownable(initialFeeRecipient) {
        feeRecipient = initialFeeRecipient;
    }

    function setFeeRecipient(address newRecipient) external onlyOwner {
        address oldRecipient = feeRecipient;
        feeRecipient = newRecipient;
        emit FeeUpdated(oldRecipient, newRecipient, feeBps);
    }

    function registerAsset(bytes32 assetId, address feed, uint256 entryFee, uint256 feeBps_, uint256 interval) external onlyOwner {
        if (assets[assetId].exists) revert AssetExists();
        if (feed == address(0) || entryFee < MIN_ENTRY_FEE || interval < MIN_INTERVAL) revert InvalidConfig();

        assets[assetId] = AssetConfig({
            exists: true,
            active: true,
            feed: feed,
            entryFee: entryFee,
            feeBps: feeBps_,
            interval: interval,
            latestRound: 0
        });
        assetCatalog.push(assetId);

        emit AssetRegistered(assetId, feed, entryFee, feeBps_, interval);
    }

    function updateAsset(bytes32 assetId, uint256 entryFee, uint256 feeBps_, uint256 interval, bool active) external onlyOwner {
        AssetConfig storage cfg = assets[assetId];
        if (!cfg.exists) revert AssetMissing();
        cfg.entryFee = entryFee;
        cfg.feeBps = feeBps_;
        cfg.interval = interval;
        cfg.active = active;
        emit AssetUpdated(assetId, entryFee, feeBps_, interval, active);
    }

    function seedFirstRound(bytes32 assetId) external onlyOwner {
        AssetConfig storage cfg = assets[assetId];
        if (!cfg.exists) revert AssetMissing();
        Round storage existing = rounds[assetId][cfg.latestRound];
        require(!existing.initialized, "already seeded");
        uint256 open = _readPrice(cfg.feed);
        _createRound(assetId, 0, block.timestamp, open);
    }

    function manualAdvance(bytes32 assetId) external onlyOwner {
        _advanceAsset(assetId);
    }

    function enterRound(
        bytes32 assetId,
        uint256 roundIndex,
        externalEuint8 encryptedChoice,
        bytes calldata proof
    ) external payable {
        AssetConfig storage cfg = assets[assetId];
        if (!cfg.exists) revert AssetMissing();
        if (!cfg.active) revert AssetInactive();

        Round storage round = rounds[assetId][roundIndex];
        if (!round.initialized) revert RoundMissing();
        if (round.settled || block.timestamp >= round.lockTime) revert RoundNotOpen();
        if (msg.value != round.entryFee) revert InvalidConfig();

        Entry storage entry = entries[assetId][roundIndex][msg.sender];
        if (entry.exists) revert AlreadyEntered();

        euint8 choice = FHE.fromExternal(encryptedChoice, proof);

        entry.exists = true;
        entry.claimed = false;
        entry.stake = msg.value;
        entry.decryptable = false;
        entry.revealed = false;
        entry.revealedChoice = 0;
        entry.decryptHandle = bytes32(0);
        entry.choiceCipher = choice;

        euint64 choice64 = FHE.asEuint64(choice);
        round.upCountEnc = FHE.add(round.upCountEnc, choice64);
        euint64 downAdd = FHE.sub(FHE.asEuint64(uint64(1)), choice64);
        round.downCountEnc = FHE.add(round.downCountEnc, downAdd);

        round.prizePool += msg.value;
        round.totalEntries += 1;
        round.players.push(msg.sender);
        playerHistory[msg.sender].push(PlayerBetRef({ assetId: assetId, roundIndex: roundIndex }));

        emit EntrySubmitted(assetId, roundIndex, msg.sender, ENCRYPTED_CHOICE);
    }

    function settleRound(bytes32 assetId, uint256 roundIndex) external onlyOwner {
        _settleRound(assetId, roundIndex);
    }

    function claimPrize(bytes32 assetId, uint256 roundIndex, uint8 revealedChoice, bytes calldata proof) external nonReentrant {
        Round storage round = rounds[assetId][roundIndex];
        if (!round.initialized) revert RoundMissing();
        if (!round.settled || round.pushAll) revert NotSettled();
        if (!round.exposureReady) revert ExposurePending();

        Entry storage entry = entries[assetId][roundIndex][msg.sender];
        if (!entry.exists) revert EntryMissing();
        if (entry.claimed) revert AlreadyClaimed();
        if (!entry.decryptable || entry.decryptHandle == bytes32(0)) revert RevealPending();

        bytes32[] memory handles = new bytes32[](1);
        handles[0] = entry.decryptHandle;
        FHE.checkSignatures(handles, abi.encode(uint8(revealedChoice)), proof);

        entry.decryptable = false;
        entry.decryptHandle = bytes32(0);
        entry.revealed = true;
        entry.revealedChoice = revealedChoice;

        if (revealedChoice != round.winningSide) revert NotWinner();
        uint256 winners = round.winnerCount;
        require(winners > 0, "no winners");

        uint256 basePayout = round.distributablePool / winners;
        uint256 payout = basePayout;
        if (round.claimedCount + 1 == winners) {
            payout = round.distributablePool - (basePayout * (winners - 1));
        }
        entry.claimed = true;
        round.claimedCount += 1;
        (bool sent, ) = payable(msg.sender).call{ value: payout }("");
        require(sent, "transfer failed");

        emit PrizeClaimed(assetId, roundIndex, msg.sender, payout);
    }

    function claimRefund(bytes32 assetId, uint256 roundIndex) external nonReentrant {
        Round storage round = rounds[assetId][roundIndex];
        if (!round.initialized) revert RoundMissing();
        Entry storage entry = entries[assetId][roundIndex][msg.sender];
        if (!entry.exists) revert EntryMissing();
        if (entry.claimed) revert AlreadyClaimed();
        if (!round.pushAll) revert NotRefundable();

        entry.claimed = true;
        (bool sent, ) = payable(msg.sender).call{ value: entry.stake }("");
        require(sent, "refund failed");

        emit RefundClaimed(assetId, roundIndex, msg.sender, entry.stake);
    }

    function requestEntryReveal(bytes32 assetId, uint256 roundIndex) external {
        Round storage round = rounds[assetId][roundIndex];
        if (!round.initialized) revert RoundMissing();
        if (!round.settled) revert NotSettled();

        Entry storage entry = entries[assetId][roundIndex][msg.sender];
        if (!entry.exists) revert EntryMissing();
        if (entry.decryptable) revert AlreadyDecryptable();

        entry.choiceCipher = FHE.makePubliclyDecryptable(entry.choiceCipher);
        entry.decryptHandle = FHE.toBytes32(entry.choiceCipher);
        entry.decryptable = true;

        emit EntryDecryptable(assetId, roundIndex, msg.sender, entry.decryptHandle);
    }

    function assetIds() external view returns (bytes32[] memory) {
        return assetCatalog;
    }

    function getAsset(bytes32 assetId) external view returns (AssetConfig memory) {
        if (!assets[assetId].exists) revert AssetMissing();
        return assets[assetId];
    }

    function getRound(bytes32 assetId, uint256 roundIndex) external view returns (RoundView memory viewData) {
        Round storage round = rounds[assetId][roundIndex];
        if (!round.initialized) revert RoundMissing();
        viewData = RoundView({
            initialized: round.initialized,
            startTime: round.startTime,
            lockTime: round.lockTime,
            settleTime: round.settleTime,
            entryFee: round.entryFee,
            prizePool: round.prizePool,
            distributablePool: round.distributablePool,
            openPrice: round.openPrice,
            closePrice: round.closePrice,
            winningSide: round.winningSide,
            settled: round.settled,
            exposureReady: round.exposureReady,
            pushAll: round.pushAll,
            winnerCount: round.winnerCount,
            totalEntries: round.totalEntries
        });
    }

    function getRoundPlayers(bytes32 assetId, uint256 roundIndex) external view returns (address[] memory) {
        Round storage round = rounds[assetId][roundIndex];
        if (!round.initialized) revert RoundMissing();
        uint256 len = round.players.length;
        address[] memory list = new address[](len);
        for (uint256 i = 0; i < len; i++) {
            list[i] = round.players[i];
        }
        return list;
    }

    function getPlayerEntry(bytes32 assetId, uint256 roundIndex, address player) external view returns (bool exists, bool claimed, uint256 stake) {
        Entry storage entry = entries[assetId][roundIndex][player];
        return (entry.exists, entry.claimed, entry.stake);
    }

    function getPlayerBetCount(address player) external view returns (uint256) {
        if (player == address(0)) revert InvalidConfig();
        return playerHistory[player].length;
    }

    function getPlayerBets(address player, uint256 offset, uint256 count) external view returns (PlayerBetView[] memory bets) {
        if (player == address(0)) revert InvalidConfig();
        if (count == 0) revert InvalidRange();

        PlayerBetRef[] storage history = playerHistory[player];
        uint256 total = history.length;
        if (offset >= total) {
            return new PlayerBetView[](0);
        }

        uint256 available = total - offset;
        uint256 length = count < available ? count : available;
        bets = new PlayerBetView[](length);

        uint256 cursor = total - 1 - offset;
        for (uint256 i = 0; i < length; i++) {
            PlayerBetRef storage refData = history[cursor];
            bets[i] = _buildPlayerBetView(refData.assetId, refData.roundIndex, player);
            if (cursor > 0) {
                cursor -= 1;
            }
        }
        return bets;
    }

    function hasEntered(bytes32 assetId, uint256 roundIndex, address player) external view returns (bool) {
        return entries[assetId][roundIndex][player].exists;
    }

    function currentRoundIndex(bytes32 assetId) external view returns (uint256) {
        AssetConfig storage cfg = assets[assetId];
        if (!cfg.exists) revert AssetMissing();
        return cfg.latestRound;
    }

    function latestFinishedRound(bytes32 assetId) external view returns (bool found, uint256 roundIndex) {
        found = hasFinishedRounds[assetId];
        roundIndex = lastFinishedRoundIndex[assetId];
    }

    function _settleRound(bytes32 assetId, uint256 roundIndex) internal {
        AssetConfig storage cfg = assets[assetId];
        if (!cfg.exists) revert AssetMissing();
        Round storage round = rounds[assetId][roundIndex];
        if (!round.initialized) revert RoundMissing();
        if (round.settled) revert AlreadySettled();

        uint256 close = _readPrice(cfg.feed);
        round.closePrice = close;
        bool priceUp = close >= round.openPrice;
        round.winningSide = priceUp ? uint8(Direction.Up) : uint8(Direction.Down);
        round.winnerCount = 0;
        round.pushAll = false;
        round.settled = true;
        lastFinishedRoundIndex[assetId] = roundIndex;
        hasFinishedRounds[assetId] = true;
        round.distributablePool = round.prizePool;
        round.feeProcessed = false;

        FHE.makePubliclyDecryptable(round.upCountEnc);
        FHE.makePubliclyDecryptable(round.downCountEnc);
        round.upExposureHandle = FHE.toBytes32(round.upCountEnc);
        round.downExposureHandle = FHE.toBytes32(round.downCountEnc);
        emit RoundSettled(assetId, roundIndex, round.openPrice, close, round.winningSide);
        emit ExposureRequested(assetId, roundIndex, round.upExposureHandle, round.downExposureHandle);
    }

    function submitExposureTotals(
        bytes32 assetId,
        uint256 roundIndex,
        uint64 upVotes,
        uint64 downVotes,
        bytes calldata proof
    ) external {
        Round storage round = rounds[assetId][roundIndex];
        if (!round.initialized) revert RoundMissing();
        if (!round.settled) revert NotSettled();
        if (round.exposureReady) revert AlreadyExposureReady();
        if (round.upExposureHandle == bytes32(0) || round.downExposureHandle == bytes32(0)) revert ExposurePending();

        bytes32[] memory handles = new bytes32[](2);
        handles[0] = round.upExposureHandle;
        handles[1] = round.downExposureHandle;

        uint64[] memory totals = new uint64[](2);
        totals[0] = upVotes;
        totals[1] = downVotes;

        FHE.checkSignatures(handles, abi.encode(totals), proof);

        round.exposureReady = true;
        round.upExposureHandle = bytes32(0);
        round.downExposureHandle = bytes32(0);
        round.revealedUp = upVotes;
        round.revealedDown = downVotes;
        bool isUpWinner = round.winningSide == uint8(Direction.Up);
        round.winnerCount = isUpWinner ? uint256(upVotes) : uint256(downVotes);
        round.pushAll = (round.winnerCount == 0);
        _finalizeRoundPayout(assetId, round);

        emit ExposureSubmitted(assetId, roundIndex, upVotes, downVotes, round.winnerCount);
    }

    function _buildPlayerBetView(bytes32 assetId, uint256 roundIndex, address player) internal view returns (PlayerBetView memory viewData) {
        Round storage round = rounds[assetId][roundIndex];
        Entry storage entry = entries[assetId][roundIndex][player];
        viewData = PlayerBetView({
            assetId: assetId,
            roundIndex: roundIndex,
            exists: entry.exists,
            claimed: entry.claimed,
            stake: entry.stake,
            settled: round.settled,
            pushAll: round.pushAll,
            exposureReady: round.exposureReady,
            winningSide: round.winningSide,
            entryFee: round.entryFee,
            prizePool: round.prizePool,
            distributablePool: round.distributablePool,
            winnerCount: round.winnerCount,
            openPrice: round.openPrice,
            closePrice: round.closePrice,
            lockTime: round.lockTime
        });
    }

    function _finalizeRoundPayout(bytes32 assetId, Round storage round) internal {
        if (round.feeProcessed) {
            return;
        }
        round.feeProcessed = true;
        if (round.pushAll) {
            round.distributablePool = 0;
            return;
        }

        AssetConfig storage cfg = assets[assetId];
        uint256 feeAmount = (round.prizePool * cfg.feeBps) / BASIS_POINTS;
        if (feeAmount > 0 && feeRecipient != address(0)) {
            (bool feeSent, ) = payable(feeRecipient).call{ value: feeAmount }("");
            if (!feeSent) revert FeeTransferFailed();
        } else {
            feeAmount = 0;
        }
        round.distributablePool = round.prizePool - feeAmount;
    }

    function _advanceAsset(bytes32 assetId) internal {
        AssetConfig storage cfg = assets[assetId];
        if (!cfg.exists) revert AssetMissing();
        Round storage current = rounds[assetId][cfg.latestRound];
        if (!current.initialized) revert RoundMissing();
        if (block.timestamp < current.settleTime) revert SettlementPending();

        if (!current.settled) {
            _settleRound(assetId, cfg.latestRound);
        }

        uint256 nextIndex = cfg.latestRound + 1;
        uint256 open = _readPrice(cfg.feed);
        _createRound(assetId, nextIndex, block.timestamp, open);
    }

    function _createRound(bytes32 assetId, uint256 roundIndex, uint256 startTime, uint256 openPrice) internal {
        AssetConfig storage cfg = assets[assetId];
        Round storage round = rounds[assetId][roundIndex];
        round.initialized = true;
        round.startTime = startTime;
        round.lockTime = startTime + cfg.interval - LOCK_BUFFER;
        round.settleTime = startTime + cfg.interval;
        round.entryFee = cfg.entryFee;
        round.prizePool = 0;
        round.distributablePool = 0;
        round.openPrice = openPrice;
        round.closePrice = 0;
        round.winningSide = 0;
        round.settled = false;
        round.exposureReady = false;
        round.pushAll = false;
        round.winnerCount = 0;
        round.totalEntries = 0;
        round.claimedCount = 0;
        round.feeProcessed = false;
        round.upCountEnc = FHE.asEuint64(0);
        round.downCountEnc = FHE.asEuint64(0);
        round.upExposureHandle = bytes32(0);
        round.downExposureHandle = bytes32(0);
        round.revealedUp = 0;
        round.revealedDown = 0;
        FHE.allowThis(round.upCountEnc);
        FHE.allowThis(round.downCountEnc);

        cfg.latestRound = roundIndex;
        emit RoundSeeded(assetId, roundIndex, round.startTime, round.lockTime, round.settleTime, openPrice);
    }

    function checkUpkeep(bytes calldata) external view override returns (bool upkeepNeeded, bytes memory performData) {
        for (uint256 i = 0; i < assetCatalog.length; i++) {
            bytes32 assetId = assetCatalog[i];
            AssetConfig storage cfg = assets[assetId];
            if (!cfg.exists || !cfg.active) continue;
            Round storage round = rounds[assetId][cfg.latestRound];
            if (round.initialized && !round.settled && block.timestamp >= round.settleTime) {
                return (true, abi.encode(assetId));
            }
        }
        return (false, bytes(""));
    }

    function performUpkeep(bytes calldata performData) external override {
        if (performData.length == 0) revert AssetMissing();
        bytes32 assetId = abi.decode(performData, (bytes32));
        _advanceAsset(assetId);
    }

    function _readPrice(address feed) internal view returns (uint256) {
        (, int256 price, , , ) = AggregatorV3Interface(feed).latestRoundData();
        require(price > 0, "invalid price");
        return uint256(price);
    }
}
