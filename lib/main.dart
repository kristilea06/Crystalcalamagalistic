import 'dart:async';
import 'package:flutter/material.dart';

void main() {
  runApp(const BeingSuitWebDashboard());
}

class BeingSuitWebDashboard extends StatelessWidget {
  const BeingSuitWebDashboard({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Being Suit Simulation Engine',
      debugShowCheckedModeBanner: false,
      theme: ThemeData.dark(useMaterial3: true).copyWith(
        scaffoldBackgroundColor: const Color(0xFF0F172A), // Slate 900
        colorScheme: ColorScheme.fromSeed(
          seedColor: Colors.blueAccent,
          brightness: Brightness.dark,
        ),
      ),
      home: const DashboardHome(),
    );
  }
}

class DashboardHome extends StatefulWidget {
  const DashboardHome({super.key});

  @override
  State<DashboardHome> createState() => _DashboardHomeState();
}

class _DashboardHomeState extends State<DashboardHome> {
  // Household members model mapped from your engine
  final List<String> _householdMembers = [
    "Kevin",
    "MyMen",
    "Joshua",
    "Ronald",
    "Lucas",
    "Jaxon",
    "Vincent",
    "Diana(JaxonsMother)",
    "James(Gramps)",
    "Weston",
    "Muaven",
    "Kathy(MyMother)",
    "Justin(myDaddy)"
  ];

  final List<String> _activityLogs = [];
  bool _isEngineRunning = false;
  Timer? _simulationTimer;

  @override
  void initState() {
    super.initState();
    _addLog("System Initialized. Engine ready for stream integration.");
  }

  void _addLog(String message) {
    setState(() {
      _activityLogs.insert(
          0, "[${DateTime.now().toLocal().toString().split('.').first}] $message");
    });
  }

  void _toggleEngine() {
    setState(() {
      _isEngineRunning = !_isEngineRunning;
    });

    if (_isEngineRunning) {
      _addLog("Engine started: Watching journal stream & actor queues...");
      _simulationTimer = Timer.periodic(const Duration(seconds: 4), (timer) {
        _runSimulationStep();
      });
    } else {
      _simulationTimer?.cancel();
      _addLog("Engine paused.");
    }
  }

  void _runSimulationStep() {
    _addLog("Polling jrnl stream (JSON payload ingested)...");
    _addLog(
        "AspectActor [HouseholdContextMonitor] evaluated: Active members -> $_householdMembers");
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
                    color: _isEngineRunning ? Colors.greenAccent : Colors.redAccent,
                  ),
                ),
                const SizedBox(width: 8),
                Text(
                  _isEngineRunning ? "ENGINE ACTIVE" : "ENGINE IDLE",
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.bold,
                    color: _isEngineRunning ? Colors.greenAccent : Colors.redAccent,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(24.0),
        child: LayoutBuilder(
          builder: (context, constraints) {
            // Narrow viewports stack the panels instead of splitting them
            // into two columns, which would overflow horizontally.
            if (constraints.maxWidth < 900) {
              return SingleChildScrollView(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _buildControlCard(),
                    const SizedBox(height: 20),
                    _buildHouseholdCard(),
                    const SizedBox(height: 20),
                    SizedBox(height: 360, child: _buildLogTerminalCard()),
                  ],
                ),
              );
            }
            return Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Left Column: Controls & Household Roster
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
                // Right Column: Live Aspect Actor Stream Log
                Expanded(
                  flex: 2,
                  child: _buildLogTerminalCard(),
                ),
              ],
            );
          },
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
              label: Text(_isEngineRunning ? 'Stop Simulation' : 'Start Simulation'),
              style: ElevatedButton.styleFrom(
                backgroundColor: _isEngineRunning ? Colors.orangeAccent : Colors.blueAccent,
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
              children: _householdMembers
                  .map((member) => Chip(
                        label: Text(member),
                        backgroundColor: const Color(0xFF334155),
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
                  onPressed: () => setState(() => _activityLogs.clear()),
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
}
