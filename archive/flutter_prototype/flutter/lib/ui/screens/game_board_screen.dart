import 'package:flutter/material.dart';
import '../../models/decision_card.dart';
import '../../simulation/difficulty_config.dart';
import '../../simulation/game_board_controller.dart';
import '../theme/app_theme.dart';
import '../widgets/hand_drawn_slot.dart';

class GameBoardScreen extends StatefulWidget {
  const GameBoardScreen({super.key});

  @override
  State<GameBoardScreen> createState() => _GameBoardScreenState();
}

class _GameBoardScreenState extends State<GameBoardScreen> {
  final GameBoardController _controller = GameBoardController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _showSnack(String message, {bool isError = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          backgroundColor: AppTheme.surfaceCard,
          content: Text(
            message,
            style: TextStyle(
              color: isError ? AppTheme.redAccent : AppTheme.goldAccent,
            ),
          ),
          duration: Duration(seconds: isError ? 2 : 3),
        ),
      );
  }

  void _handleNextTurn() {
    final snackMsg = _controller.nextTurn();
    if (snackMsg != null) {
      _showSnack(snackMsg);
    }
  }

  void _handlePlayCard(DecisionCard card) {
    final outcome = _controller.playCard(card);
    if (outcome.message != null) {
      _showSnack(outcome.message!, isError: outcome.isError);
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: _controller,
      builder: (context, _) {
        final cfg = _controller.config;
        return Scaffold(
          backgroundColor: AppTheme.background,
          appBar: AppBar(
            backgroundColor: AppTheme.surfaceCard,
            elevation: 0,
            title: Row(
              children: [
                const Icon(
                  Icons.account_balance_rounded,
                  color: AppTheme.goldAccent,
                  size: 20,
                ),
                const SizedBox(width: 8),
                const Flexible(
                  child: Text(
                    'GENERATION ZUKUNFT',
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 0.4,
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                  decoration: BoxDecoration(
                    color: Colors.white.withAlpha(15),
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: Text(
                    cfg.label,
                    style: const TextStyle(
                      fontSize: 11,
                      color: AppTheme.textSecondary,
                    ),
                  ),
                ),
              ],
            ),
            actions: [
              PopupMenuButton<DifficultyLevel>(
                tooltip: 'Schwierigkeitsgrad wählen',
                icon: const Icon(Icons.tune_rounded, color: AppTheme.goldAccent),
                color: AppTheme.surfaceCard,
                initialValue: _controller.difficulty,
                onSelected: _controller.switchDifficulty,
                itemBuilder: (ctx) => [
                  for (final level in DifficultyLevel.values)
                    PopupMenuItem(
                      value: level,
                      child: Text(
                        DifficultyConfigs.get(level).label,
                        style: TextStyle(
                          fontWeight: _controller.difficulty == level
                              ? FontWeight.w800
                              : FontWeight.w500,
                          color: _controller.difficulty == level
                              ? AppTheme.goldAccent
                              : AppTheme.textPrimary,
                        ),
                      ),
                    ),
                ],
              ),
              IconButton(
                icon: const Icon(
                  Icons.refresh_rounded,
                  color: AppTheme.textSecondary,
                ),
                tooltip: 'Simulation zurücksetzen (2026)',
                onPressed: _controller.resetSimulation,
              ),
              const SizedBox(width: 4),
            ],
          ),
          body: SafeArea(
            child: LayoutBuilder(
              builder: (context, constraints) {
                final isDesktop = constraints.maxWidth >= 820;
                if (isDesktop) {
                  return Row(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Expanded(
                        flex: 4,
                        child: Container(
                          padding: const EdgeInsets.all(20),
                          decoration: const BoxDecoration(
                            border: Border(
                              right: BorderSide(color: AppTheme.borderHairline),
                            ),
                          ),
                          child: _buildMacroColumn(cfg),
                        ),
                      ),
                      Expanded(
                        flex: 6,
                        child: Padding(
                          padding: const EdgeInsets.all(24),
                          child: _buildCardsColumn(crossAxisCount: 2),
                        ),
                      ),
                    ],
                  );
                }

                // iOS / iPhone / schmales Tablet Layout
                return DefaultTabController(
                  length: 2,
                  child: Column(
                    children: [
                      Container(
                        color: AppTheme.surfaceCard,
                        child: const TabBar(
                          indicatorColor: AppTheme.goldAccent,
                          labelColor: AppTheme.goldAccent,
                          unselectedLabelColor: AppTheme.textSecondary,
                          tabs: [
                            Tab(text: 'Cockpit & Hebel'),
                            Tab(text: 'Reformkarten'),
                          ],
                        ),
                      ),
                      Expanded(
                        child: TabBarView(
                          children: [
                            Padding(
                              padding: const EdgeInsets.all(16),
                              child: _buildMacroColumn(cfg),
                            ),
                            Padding(
                              padding: const EdgeInsets.all(16),
                              child: _buildCardsColumn(
                                crossAxisCount:
                                    constraints.maxWidth >= 560 ? 2 : 1,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                );
              },
            ),
          ),
        );
      },
    );
  }

  Widget _buildMacroColumn(DifficultyConfig cfg) {
    final state = _controller.state;
    final status = _controller.status;
    final statusMessage = _controller.statusMessage;

    return SingleChildScrollView(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'JAHR ${state.year}',
                    style: const TextStyle(
                      fontSize: 26,
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.5,
                      color: AppTheme.goldAccent,
                    ),
                  ),
                  Text(
                    'Kapital: ${_controller.politicalCapital} Pkt | Rücklage: ${_controller.reserveMonths.toStringAsFixed(2)} Mon.',
                    style: const TextStyle(
                      fontSize: 11,
                      color: AppTheme.textSecondary,
                    ),
                  ),
                ],
              ),
              ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor: status == GameStatus.playing
                      ? AppTheme.goldAccent
                      : Colors.white.withAlpha(20),
                  foregroundColor: status == GameStatus.playing
                      ? Colors.black
                      : AppTheme.textSecondary,
                  padding:
                      const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(8),
                  ),
                ),
                onPressed: status == GameStatus.playing
                    ? _handleNextTurn
                    : _controller.resetSimulation,
                icon: Icon(
                  status == GameStatus.playing
                      ? Icons.fast_forward_rounded
                      : Icons.replay_rounded,
                  size: 18,
                ),
                label: Text(
                  status == GameStatus.playing ? '+1 Jahr' : 'Neu starten',
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
              ),
            ],
          ),
          if (statusMessage != null) ...[
            const SizedBox(height: 12),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: (status == GameStatus.victory
                        ? AppTheme.greenAccent
                        : AppTheme.redAccent)
                    .withAlpha(28),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(
                  color: status == GameStatus.victory
                      ? AppTheme.greenAccent
                      : AppTheme.redAccent,
                ),
              ),
              child: Text(
                statusMessage,
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: status == GameStatus.victory
                      ? AppTheme.greenAccent
                      : AppTheme.redAccent,
                ),
              ),
            ),
          ],
          const SizedBox(height: 16),
          _buildMetricCard(
            label: 'Beitragssatz Rentenkasse (Limit ${cfg.maxContributionRate}%)',
            value: '${state.contributionRate.toStringAsFixed(2)} %',
            subtext: state.contributionRate > cfg.ratePenaltyThreshold
                ? 'Erhöhte Belastung für Beitragszahler'
                : 'Stabil im Zielkorridor',
            accentColor: state.contributionRate > cfg.ratePenaltyThreshold
                ? AppTheme.redAccent
                : AppTheme.blueAccent,
          ),
          const SizedBox(height: 12),
          _buildMetricCard(
            label: 'Generationenkapital (Aktienfonds)',
            value: '${state.generationCapitalFund.toStringAsFixed(1)} Mrd. €',
            subtext: state.year >= 2035
                ? 'Ausschüttung an GRV: ${state.fundPayoutToGRV.toStringAsFixed(1)} Mrd. €/Jahr'
                : 'Aufbauphase bis 2035 (Ziel: ~200 Mrd. €)',
            accentColor: AppTheme.goldAccent,
          ),
          const SizedBox(height: 12),
          _buildMetricCard(
            label: 'Altenquotient & Zufriedenheit',
            value: '${state.dependencyRatio.toStringAsFixed(2)} : 1',
            subtext:
                'Jugend: ${_controller.youthSatisfaction}% | Rentner: ${_controller.retireeSatisfaction}%',
            accentColor: state.dependencyRatio < 1.6
                ? AppTheme.redAccent
                : AppTheme.greenAccent,
          ),
          const SizedBox(height: 12),
          _buildMetricCard(
            label: 'Rentenniveau (Min. ${cfg.minPensionLevel}%)',
            value: '${state.pensionLevel.toStringAsFixed(1)} %',
            subtext: _controller.forceHaltelinie
                ? 'Haltelinie 48% aktiv (bis 2039)'
                : 'Nachhaltigkeitsfaktor aktiv',
            accentColor: state.pensionLevel < cfg.minPensionLevel + 0.5
                ? AppTheme.redAccent
                : AppTheme.greenAccent,
          ),
          const SizedBox(height: 20),
          const Text(
            'POLITISCHE STELLSCHRAUBEN',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: AppTheme.textSecondary,
              letterSpacing: 0.5,
            ),
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Haltelinie 48% erzwingen',
                      style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                    ),
                    Text(
                      'Rentenpaket II: Garantiert Niveau bis 2039',
                      style: TextStyle(
                        fontSize: 11,
                        color: AppTheme.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              Switch(
                value: _controller.forceHaltelinie,
                activeTrackColor: AppTheme.goldAccent.withAlpha(140),
                thumbColor: WidgetStateProperty.resolveWith((states) {
                  if (states.contains(WidgetState.selected)) {
                    return AppTheme.goldAccent;
                  }
                  return AppTheme.textSecondary;
                }),
                onChanged: status == GameStatus.playing
                    ? _controller.setForceHaltelinie
                    : null,
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            'Zusatzkredit Generationenkapital: +${_controller.extraCredit.toInt()} Mrd. €',
            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
          ),
          Slider(
            value: _controller.sliderExtraCredit.clamp(0.0, 30.0),
            min: 0,
            max: 30,
            divisions: 6,
            activeColor: AppTheme.goldAccent,
            onChanged:
                status == GameStatus.playing ? _controller.setExtraCredit : null,
          ),
        ],
      ),
    );
  }

  Widget _buildCardsColumn({required int crossAxisCount}) {
    final cards = _controller.availableCards;
    final rows = <Widget>[];

    for (int i = 0; i < cards.length; i += crossAxisCount) {
      if (crossAxisCount == 1) {
        rows.add(
          Padding(
            padding: const EdgeInsets.only(bottom: 14),
            child: _buildCardTile(cards[i], expandBody: false),
          ),
        );
      } else {
        final first = _buildCardTile(cards[i], expandBody: true);
        final second = i + 1 < cards.length
            ? _buildCardTile(cards[i + 1], expandBody: true)
            : null;
        rows.add(
          Padding(
            padding: const EdgeInsets.only(bottom: 14),
            child: IntrinsicHeight(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Expanded(child: first),
                  const SizedBox(width: 14),
                  Expanded(child: second ?? const SizedBox.shrink()),
                ],
              ),
            ),
          ),
        );
      }
    }

    return SingleChildScrollView(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const HandDrawnSlot(
            assetPath: 'assets/images/backgrounds/bg_berlin_future_skyline.png',
            title: 'Szenario-Hintergrund: Berlin 2026-2060',
            designerInstruction:
                'Reichstag & Zukunftsskyline mit Solar und Finanzviertel. Stil: Hand-Drawn Ink & Wash, Dark Mode tauglich.',
            width: double.infinity,
            height: 150,
          ),
          const SizedBox(height: 20),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'REFORMKARTEN',
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 0.5,
                ),
              ),
              Text(
                '${_controller.playedCardIds.length}/${cards.length} aktiv | ${_controller.politicalCapital} Pkt',
                style: const TextStyle(
                  fontSize: 12,
                  color: AppTheme.textSecondary,
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          ...rows,
        ],
      ),
    );
  }

  Widget _buildCardTile(DecisionCard card, {required bool expandBody}) {
    final isPlayed = _controller.playedCardIds.contains(card.id);
    final canAfford = _controller.politicalCapital >= card.politicalCapitalCost;

    final body = Padding(
      padding: const EdgeInsets.all(12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Text(
                      card.title,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Text(
                    '${card.politicalCapitalCost} Pkt',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: canAfford ? AppTheme.goldAccent : AppTheme.redAccent,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 2),
              Text(
                card.subtitle,
                style: const TextStyle(
                  fontSize: 11,
                  color: AppTheme.goldAccent,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                card.description,
                maxLines: 3,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 11,
                  color: AppTheme.textSecondary,
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: isPlayed
                    ? Colors.white.withAlpha(20)
                    : canAfford
                        ? AppTheme.goldAccent
                        : Colors.white.withAlpha(15),
                foregroundColor:
                    isPlayed || !canAfford ? AppTheme.textSecondary : Colors.black,
                padding: const EdgeInsets.symmetric(vertical: 8),
              ),
              onPressed:
                  isPlayed || !canAfford ? null : () => _handlePlayCard(card),
              child: Text(
                isPlayed
                    ? 'Bereits aktiv'
                    : canAfford
                        ? 'Ausspielen'
                        : 'Zu wenig Kapital',
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ),
        ],
      ),
    );

    return Container(
      decoration: BoxDecoration(
        color: AppTheme.surfaceCard,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: isPlayed ? AppTheme.goldAccent : AppTheme.borderHairline,
          width: isPlayed ? 1.5 : 1,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          HandDrawnSlot(
            assetPath: card.artworkAssetPath,
            title: card.title,
            designerInstruction: card.requiredSketchNotes,
            width: double.infinity,
            height: 100,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(11)),
          ),
          if (expandBody) Expanded(child: body) else body,
        ],
      ),
    );
  }

  Widget _buildMetricCard({
    required String label,
    required String value,
    required String subtext,
    required Color accentColor,
  }) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppTheme.surfaceCard,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppTheme.borderHairline),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: const TextStyle(fontSize: 12, color: AppTheme.textSecondary),
          ),
          const SizedBox(height: 4),
          Text(
            value,
            style: TextStyle(
              fontSize: 22,
              fontWeight: FontWeight.w800,
              color: accentColor,
              fontFeatures: const [FontFeature.tabularFigures()],
            ),
          ),
          const SizedBox(height: 2),
          Text(
            subtext,
            style: TextStyle(
              fontSize: 11,
              color: AppTheme.textSecondary.withAlpha(230),
            ),
          ),
        ],
      ),
    );
  }
}
