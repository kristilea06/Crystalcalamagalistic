import 'dart:async';
import 'dart:math';
import 'package:flutter/material.dart';
import 'package:fl_chart/fl_chart.dart';
import 'models/metrics.dart';
import 'widgets/resonant_bar_chart.dart';
import 'widgets/household_pie_chart.dart';
import 'widgets/activity_line_chart.dart';
import 'widgets/operational_bar_chart.dart';

class DashboardHome extends StatefulWidget {
  final String ownerName;

  const DashboardHome({super.key, required this.ownerName});

  @override
  State<DashboardHome> createState() => _DashboardHomeState();
}

class _DashboardHomeState extends State<DashboardHome> {
  // Household members model mapped from your engine
  final List<HouseholdGroup> _householdGroups = [
    HouseholdGroup(
      name: 'ColoradoPeeps',
      members: ['Kevin', 'MyMen', 'Joshua'],
      color: const Color(0xFF60A5FA),
    ),
    HouseholdGroup(
      name: "Buchanan (Buck's)",
      members: ['Ronald'],
      color: const Color(0xFFF472B6),
    ),
    HouseholdGroup(
      name: 'visitationRites',
      members: ['Lucas'],
      color: const Color(0xFF34D399),
    ),
    HouseholdGroup(
      name: 'incarcerated',
      members: ['Jaxon'],
      color: const Color(0xFFFBBF24),
    ),
    HouseholdGroup(
      name: 'TheTalleys',
      members: ['Vincent', "Diana (Jaxon's Mother)", 'James (Gramps)'],
      color: const Color(0xFFA78BFA),
    ),
    HouseholdGroup(
      name: 'N',
      members: ['Weston', 'Muaven'],
      color: const Color(0xFFFB923C),
    ),
    HouseholdGroup(
      name: 'AlienVisitors',
      members: ['Kathy (My Mother)', 'Justin (my Daddy)'],
      color: const Color(0xFF22D3EE),
    ),
  ];

  // Resonant tuning parameters from the IntegratedBeingSuit model
  final Map<String, double> _resonantVariables = {
    'autonomy': 0.9,
    'deep_focus': 0.8,
    'connection': 0.7,
    'novelty': 0.5,
  };

  final OperationalMetrics _operational = OperationalMetrics();
  final List<String> _activityLogs = [];
  final List<FlSpot> _activityHistory = [const FlSpot(0, 0)];
  int _tick = 0;
  bool _isEngineRunning = false;
  Timer? _simulationTimer;
  final Random _rng = Random();

  @override
  void initState() {
    super.initState();
    _addLog("System Initialized. Engine ready for stream integration.");
  }

  void _addLog(String message) {
    _activityLogs.insert(
        0, "[${DateTime.now().toLocal().toString().split('.').first}] $message");
  }

  void _toggleEngine() {
    setState(() => _isEngineRunning = !_isEngineRunning);
    if (_isEngineRunning) {
      _addLog("Engine started: Watching journal stream & actor queues...");
      _simulationTimer =
          Timer.periodic(const Duration(seconds: 4), (_) => _runSimulationStep());
    } else {
      _simulationTimer?.cancel();
      _addLog("Engine paused.");
      setState(() {});
    }
  }

  void _runSimulationStep() {
    _tick++;
    // Small random walk on operational telemetry, mirroring the suit model
    _operational.resonance =
        (_operational.resonance + (_rng.nextDouble() - 0.5) * 0.08)
            .clamp(0.0, 1.0);
    _operational.friction =
        (_operational.friction + (_rng.nextDouble() - 0.5) * 0.06)
            .clamp(0.0, 1.0);
    _operational.distance =
        (_operational.distance + (_rng.nextDouble() - 0.5) * 3.0)
            .clamp(0.0, 50.0);
    _operational.evaluate();

    _addLog("Polling jrnl stream (JSON payload ingested)...");
    final memberNames =
        _householdGroups.expand((g) => g.members).join(', ');
    _addLog(
        "AspectActor [HouseholdContextMonitor] evaluated: Active members -> $memberNames");
    _addLog(
        "Suit state -> ${_operational.currentState} (resonance ${_operational.resonance.toStringAsFixed(2)}, friction ${_operational.friction.toStringAsFixed(2)})");

    setState(() {
      _activityHistory.add(FlSpot(_tick.toDouble(), _activityLogs.length.toDouble()));
      if (_activityHistory.length > 30) _activityHistory.removeAt(0);
    });
  }

  @override
  void dispose() {
    _simulationTimer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Being Suit Engine // Dashboard'),
        backgroundColor: const Color(0xFF1E293B),
        elevation: 0,
        actions: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16.0),
            alignment: Alignment.center,
            child: Row(
              children: [
                Container(
                  width: 10,
                  height: 10,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: _isEngineRunning
                        ? Colors.greenAccent
                        : Colors.redAccent,
                  ),
                ),
                const SizedBox(width: 8),
                Text(
                  _isEngineRunning ? "ENGINE ACTIVE" : "ENGINE IDLE",
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.bold,
                    color: _isEngineRunning
                        ? Colors.greenAccent
                        : Colors.redAccent,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  flex: 1,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      _buildControlCard(),
                      const SizedBox(height: 20),
                      _buildHouseholdCard(),
                    ],
                  ),
                ),
                const SizedBox(width: 24),
                Expanded(
                  flex: 2,
                  child: SizedBox(
                    height: 460,
                    child: _buildLogTerminalCard(),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 28),
            _buildChartsHeader(),
            const SizedBox(height: 16),
            _buildChartsSection(),
          ],
        ),
      ),
    );
  }

  Widget _buildControlCard() {
    return Card(
      color: const Color(0xFF1E293B),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: Padding(
        padding: const EdgeInsets.all(20.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Master Engine Control',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 10),
            const Text(
              'Manage the background simulation loop and trigger manual execution cycles.',
              style: TextStyle(color: Colors.grey, fontSize: 13),
            ),
            const SizedBox(height: 20),
            ElevatedButton.icon(
              onPressed: _toggleEngine,
              icon: Icon(_isEngineRunning ? Icons.pause : Icons.play_arrow),
              label:
                  Text(_isEngineRunning ? 'Stop Simulation' : 'Start Simulation'),
              style: ElevatedButton.styleFrom(
                backgroundColor:
                    _isEngineRunning ? Colors.orangeAccent : Colors.blueAccent,
                foregroundColor: Colors.white,
                minimumSize: const Size.fromHeight(45),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHouseholdCard() {
    return Card(
      color: const Color(0xFF1E293B),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: Padding(
        padding: const EdgeInsets.all(20.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'HouseholdMembers() Context',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 10),
            const Text(
              'Active entities injected into message metadata:',
              style: TextStyle(color: Colors.grey, fontSize: 13),
            ),
            const SizedBox(height: 15),
            Wrap(
              spacing: 8.0,
              runSpacing: 8.0,
              children: _householdGroups
                  .expand((g) => g.members.map((m) => MapEntry(g, m)))
                  .map((e) => Chip(
                        label: Text(e.value),
                        backgroundColor: e.key.color.withOpacity(0.25),
                        side: BorderSide(color: e.key.color.withOpacity(0.6)),
                        labelStyle: const TextStyle(color: Colors.white),
                      ))
                  .toList(),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildLogTerminalCard() {
    return Card(
      color: const Color(0xFF1E293B),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: Padding(
        padding: const EdgeInsets.all(20.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Aspect Actor Event Stream',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                ),
                IconButton(
                  icon: const Icon(Icons.cleaning_services, size: 18),
                  tooltip: 'Clear Logs',
                  onPressed: () => setState(() {
                    _activityLogs.clear();
                    _activityHistory.clear();
                    _activityHistory.add(const FlSpot(0, 0));
                    _tick = 0;
                  }),
                ),
              ],
            ),
            const SizedBox(height: 10),
            Expanded(
              child: Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFF090D16),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: const Color(0xFF334155)),
                ),
                child: ListView.builder(
                  itemCount: _activityLogs.length,
                  itemBuilder: (context, index) {
                    return Padding(
                      padding: const EdgeInsets.symmetric(vertical: 4.0),
                      child: Text(
                        _activityLogs[index],
                        style: const TextStyle(
                          fontFamily: 'monospace',
                          fontSize: 13,
                          color: Colors.greenAccent,
                        ),
                      ),
                    );
                  },
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildChartsHeader() {
    return Row(
      children: [
        const Icon(Icons.insights, size: 20, color: Colors.blueAccent),
        const SizedBox(width: 8),
        const Text(
          'Metrics Visualization',
          style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
        ),
        const Spacer(),
        Text(
          'Owner: ${widget.ownerName}',
          style: const TextStyle(color: Colors.grey, fontSize: 12),
        ),
      ],
    );
  }

  Widget _buildChartsSection() {
    return Wrap(
      spacing: 16,
      runSpacing: 16,
      children: [
        _buildChartCard(
          'Resonant Variables',
          'Tuning parameters (0–1)',
          ResonantBarChart(data: _resonantVariables),
        ),
        _buildChartCard(
          'Operational State',
          'Suit telemetry — ${_operational.currentState}',
          OperationalBarChart(metrics: _operational),
        ),
        _buildChartCard(
          'Household Distribution',
          'Members per context group',
          HouseholdPieChart(groups: _householdGroups),
        ),
        _buildChartCard(
          'Event Activity',
          'Cumulative stream events over time',
          ActivityLineChart(spots: _activityHistory),
        ),
      ],
    );
  }

  Widget _buildChartCard(String title, String subtitle, Widget chart) {
    return SizedBox(
      width: 360,
      height: 260,
      child: Card(
        color: const Color(0xFF1E293B),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style:
                    const TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 4),
              Text(
                subtitle,
                style: const TextStyle(color: Colors.grey, fontSize: 12),
              ),
              const SizedBox(height: 12),
              Expanded(child: chart),
            ],
          ),
        ),
      ),
    );
  }
}
