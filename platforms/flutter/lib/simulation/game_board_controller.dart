import 'dart:math';
import 'package:flutter/foundation.dart';
import '../models/decision_card.dart';
import '../models/macro_state.dart';
import '../utils/score_history.dart';
import 'difficulty_config.dart';
import 'game_events.dart';
import 'pension_engine.dart';

enum GameStatus { playing, victory, gameOver }

class CardPlayOutcome {
  final bool played;
  final String? message;
  final bool isError;

  const CardPlayOutcome({
    required this.played,
    this.message,
    this.isError = false,
  });
}

class GameBoardController extends ChangeNotifier {
  DifficultyLevel _difficulty = DifficultyLevel.hard;
  late MacroState _state;
  final List<MacroState> _history = [];
  final List<DecisionCard> _availableCards = GameEventsCatalog.getAvailableCards();
  final List<String> _playedCardIds = [];

  int _politicalCapital = 50;
  int _youthSatisfaction = 68;
  int _retireeSatisfaction = 70;
  double _reserveMonths = 1.35;
  int _score = 100;
  GameStatus _status = GameStatus.playing;
  String? _statusMessage;

  double _extraCredit = 0.0;
  double _retirementAgeShift = 0.0;
  double _structuralContributionDelta = 0.0;
  double _structuralPensionLevelDelta = 0.0;
  double _oneTimeFederalSubsidyDelta = 0.0;
  int _marketBoostYearsRemaining = 0;
  double _marketBoostPercent = 0.0;
  bool _forceHaltelinie = true;

  String _runId = 'run_${DateTime.now().millisecondsSinceEpoch}';

  GameBoardController({DifficultyLevel initialDifficulty = DifficultyLevel.hard}) {
    initCampaign(initialDifficulty);
  }

  DifficultyLevel get difficulty => _difficulty;
  DifficultyConfig get config => DifficultyConfigs.get(_difficulty);
  MacroState get state => _state;
  List<MacroState> get history => List.unmodifiable(_history);
  List<DecisionCard> get availableCards => _availableCards;
  List<String> get playedCardIds => List.unmodifiable(_playedCardIds);
  int get politicalCapital => _politicalCapital;
  int get youthSatisfaction => _youthSatisfaction;
  int get retireeSatisfaction => _retireeSatisfaction;
  double get reserveMonths => _reserveMonths;
  int get score => _score;
  GameStatus get status => _status;
  String? get statusMessage => _statusMessage;
  double get extraCredit => _extraCredit;
  bool get forceHaltelinie => _forceHaltelinie;

  void initCampaign(DifficultyLevel level) {
    final cfg = DifficultyConfigs.get(level);
    _runId = 'run_${DateTime.now().millisecondsSinceEpoch}';
    _difficulty = level;
    _state = PensionEngine.createInitialState();
    _history
      ..clear()
      ..add(_state);
    _playedCardIds.clear();
    _politicalCapital = cfg.startingPoliticalCapital;
    _youthSatisfaction = cfg.startingYouthSatisfaction;
    _retireeSatisfaction = cfg.startingRetireeSatisfaction;
    _reserveMonths = cfg.startingReserveMonths;
    _score = 100;
    _status = GameStatus.playing;
    _statusMessage = null;
    _extraCredit = 0.0;
    _retirementAgeShift = 0.0;
    _structuralContributionDelta = 0.0;
    _structuralPensionLevelDelta = 0.0;
    _oneTimeFederalSubsidyDelta = 0.0;
    _marketBoostYearsRemaining = 0;
    _marketBoostPercent = 0.0;
    _forceHaltelinie = true;
    notifyListeners();
  }

  void switchDifficulty(DifficultyLevel level) {
    initCampaign(level);
  }

  void resetSimulation() {
    initCampaign(_difficulty);
  }

  void setExtraCredit(double value) {
    if (_status != GameStatus.playing) return;
    _extraCredit = value;
    notifyListeners();
  }

  void setForceHaltelinie(bool value) {
    if (_status != GameStatus.playing) return;
    _forceHaltelinie = value;
    notifyListeners();
  }

  void _persistRunScore() {
    if (_state.year <= 2026 && _status == GameStatus.playing) return;
    final cfg = config;
    ScoreHistoryStore.upsert(
      SavedRunScore(
        id: _runId,
        updatedAt: DateTime.now().toIso8601String(),
        difficultyLabel: cfg.label,
        status: _status.name,
        year: _state.year,
        score: _score.clamp(0, 99999),
        contributionRate: _state.contributionRate,
        pensionLevel: _state.pensionLevel,
        generationCapitalFund: _state.generationCapitalFund,
      ),
    );
  }

  String? nextTurn() {
    if (_status != GameStatus.playing) return null;
    final cfg = config;
    final nextYear = _state.year + 1;
    final shock = cfg.marketShocks[nextYear];

    double marketReturn = shock != null ? shock.returnPercent : 6.5;
    if (_marketBoostYearsRemaining > 0) {
      final boost = _marketBoostPercent > 0 ? _marketBoostPercent : 9.8;
      marketReturn = max(marketReturn, boost);
    }

    final nextState = PensionEngine.stepNextYear(
      current: _state,
      extraCapitalCredit: _extraCredit,
      marketReturnOverride: marketReturn,
      loanInterestRatePercent: cfg.loanInterestRate,
      extraRetirementAgeMonths: _retirementAgeShift,
      federalSubsidyDelta: _oneTimeFederalSubsidyDelta,
      structuralContributionDelta: _structuralContributionDelta,
      structuralPensionLevelDelta: _structuralPensionLevelDelta,
      forceHaltelinie48: _forceHaltelinie,
    );

    // Dynamischer Druck auf Jugend & Rentner analog zu gameBalanceEngine.ts
    final rateDiff = cfg.ratePenaltyThreshold - nextState.contributionRate;
    final rateEffect = rateDiff >= 0
        ? min(2.5, rateDiff * 2.0) * (_youthSatisfaction > 75 ? 0.35 : 1.0)
        : rateDiff * cfg.youthPenaltyMultiplier;

    final pensionDiff = nextState.pensionLevel - 48.0;
    final pensionEffect = pensionDiff >= 0
        ? min(2.0, pensionDiff * 3.0) * (_retireeSatisfaction > 75 ? 0.35 : 1.0)
        : pensionDiff * cfg.retireePenaltyMultiplier;

    _youthSatisfaction = (_youthSatisfaction + rateEffect).round().clamp(0, 100);
    _retireeSatisfaction = (_retireeSatisfaction + pensionEffect).round().clamp(0, 100);

    final isBoomerWave = nextYear >= 2030 && nextYear <= 2039;
    double reserveChange =
        isBoomerWave ? -cfg.reserveBurnBase : -cfg.reserveBurnBase * 0.25;
    if (nextState.fundPayoutToGRV >= 6.0) {
      reserveChange += 0.09;
    }
    if (nextState.contributionRate >= 21.5) {
      reserveChange += 0.05;
    }
    _reserveMonths = double.parse(
      (_reserveMonths + reserveChange).clamp(0.0, 3.0).toStringAsFixed(2),
    );

    final capitalEarned =
        (_youthSatisfaction >= 50 && _retireeSatisfaction >= 50)
            ? cfg.capitalRegenGood
            : cfg.capitalRegenLow;
    _politicalCapital = min(100, _politicalCapital + capitalEarned);

    final diffMultiplier = _difficulty == DifficultyLevel.hardcore
        ? 1.5
        : _difficulty == DifficultyLevel.hard
            ? 1.25
            : 1.0;
    final addedScore = (((_youthSatisfaction + _retireeSatisfaction) / 2.0 +
                nextState.generationCapitalFund / 5.0) *
            diffMultiplier)
        .round();
    _score += addedScore;

    _extraCredit = 0.0;
    _oneTimeFederalSubsidyDelta = 0.0;
    if (_marketBoostYearsRemaining > 0) {
      _marketBoostYearsRemaining -= 1;
    }

    _state = nextState;
    _history.add(nextState);

    if (_youthSatisfaction <= 0 ||
        nextState.contributionRate > cfg.maxContributionRate) {
      _status = GameStatus.gameOver;
      _statusMessage =
          'Beitragssatz (${nextState.contributionRate.toStringAsFixed(1)} %) oder Jugend-Protest überlastet.';
    } else if (_retireeSatisfaction <= 0 ||
        nextState.pensionLevel < cfg.minPensionLevel) {
      _status = GameStatus.gameOver;
      _statusMessage =
          'Rentenniveau (${nextState.pensionLevel.toStringAsFixed(1)} %) unter kritischer Grenze.';
    } else if (_reserveMonths <= 0) {
      _status = GameStatus.gameOver;
      _statusMessage = 'Nachhaltigkeitsrücklage der Rentenkasse erschöpft.';
    } else if (nextState.year >= 2045) {
      _status = GameStatus.victory;
      _statusMessage =
          'Jahr 2045 erfolgreich im Modus ${cfg.label} gemeistert!';
    }

    notifyListeners();
    _persistRunScore();

    return shock != null ? '${shock.label} in $nextYear' : null;
  }

  CardPlayOutcome playCard(DecisionCard card) {
    if (_status != GameStatus.playing) {
      return const CardPlayOutcome(played: false);
    }
    if (_playedCardIds.contains(card.id)) {
      return const CardPlayOutcome(played: false);
    }
    if (_politicalCapital < card.politicalCapitalCost) {
      return CardPlayOutcome(
        played: false,
        message:
            'Zu wenig politisches Kapital (${card.politicalCapitalCost} benötigt).',
        isError: true,
      );
    }

    _playedCardIds.add(card.id);
    _politicalCapital = max(0, _politicalCapital - card.politicalCapitalCost);
    _score += 85;
    _extraCredit += card.deltaGenerationFundMrd;
    _retirementAgeShift += card.deltaRetirementAge;
    _structuralContributionDelta = double.parse(
      (_structuralContributionDelta + card.deltaContributionRate)
          .clamp(-1.6, 1.6)
          .toStringAsFixed(2),
    );
    _structuralPensionLevelDelta = double.parse(
      (_structuralPensionLevelDelta + card.deltaPensionLevel)
          .clamp(-2.0, 2.0)
          .toStringAsFixed(2),
    );
    _oneTimeFederalSubsidyDelta += card.deltaFederalSubsidyMrd;
    _youthSatisfaction =
        (_youthSatisfaction + card.deltaYouthSatisfaction).clamp(0, 100);
    _retireeSatisfaction =
        (_retireeSatisfaction + card.deltaRetireeSatisfaction).clamp(0, 100);

    if (card.marketBoostYears > 0) {
      _marketBoostYearsRemaining =
          max(_marketBoostYearsRemaining, card.marketBoostYears);
      _marketBoostPercent = max(_marketBoostPercent, card.marketBoostPercent);
    }

    if (card.deltaGenerationFundMrd > 0) {
      _state = _state.copyWith(
        generationCapitalFund: double.parse(
          (_state.generationCapitalFund + card.deltaGenerationFundMrd)
              .toStringAsFixed(1),
        ),
      );
    }

    notifyListeners();
    return CardPlayOutcome(
      played: true,
      message: 'Reform beschlossen: ${card.title}',
    );
  }
}
