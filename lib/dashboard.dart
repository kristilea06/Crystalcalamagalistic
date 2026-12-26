import 'dart:async';
import 'dart:math';
import 'package:flutter/material.dart';
import 'package:fl_chart/fl_chart.dart';
import 'models/metrics.dart';
import 'models/mesh_network.dart';
import 'models/journal.dart';
import 'models/app_store.dart';
import 'widgets/resonant_bar_chart.dart';
import 'widgets/household_pie_chart.dart';
import 'widgets/activity_line_chart.dart';
import 'widgets/operational_bar_chart.dart';
import 'widgets/mesh_network_panel.dart';

enum _HouseholdSort { name, count }
enum _ResonantSort { name, valueDesc }
enum _MemberGrouping { mesh, context }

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
    HouseholdGroup(
      name: 'Friends',
      members: ['Veto', 'Sparky', 'Chris', 'Garret', 'Hunter'],
      color: const Color(0xFFF87171),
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

  final MeshNetworkRegistry _meshRegistry = MeshNetworkRegistry();
  final JournalBook _journals = JournalBook();

  // Sort & filter state
  String _householdSearch = '';
  String? _householdGroupFilter; // null / 'All' = every group
  _HouseholdSort _householdSort = _HouseholdSort.name;
  String _logFilter = '';
  bool _logSortNewest = true;
  _ResonantSort _resonantSort = _ResonantSort.name;
  _MemberGrouping _memberGrouping = _MemberGrouping.mesh;
  String _globalQuery = '';

  @override
  void initState() {
    super.initState();
    _loadState();
    _addLog("System Initialized. Engine ready for stream integration.");
  }

  void _loadState() {
    final data = AppStore.load();
    if (data == null) return;
    final groups = data['groups'];
    if (groups is List) {
      final loaded = groups
          .whereType<Map>()
          .map((m) => HouseholdGroup.fromJson(Map<String, dynamic>.from(m)))
          .toList();
      if (loaded.isNotEmpty) {
        _householdGroups
          ..clear()
          ..addAll(loaded);
      }
    }
    final mesh = data['mesh'];
    if (mesh is List) _meshRegistry.loadJson(mesh);
    final journals = data['journals'];
    if (journals is Map) {
      _journals.loadJson(Map<String, dynamic>.from(journals));
    }
  }

  void _persist() {
    AppStore.save({
      'groups': _householdGroups.map((g) => g.toJson()).toList(),
      'mesh': _meshRegistry.toJson(),
      'journals': _journals.toJson(),
    });
  }

  String _formatTime(DateTime time) =>
      time.toLocal().toString().split('.').first;

  void _addLog(String message) {
    _activityLogs.insert(
        0, "[${DateTime.now().toLocal().toString().split('.').first}] $message");
  }

  /// Prompts for a name and context group, then adds a household member.
  Future<void> _addHouseholdMember() async {
    final nameController = TextEditingController();
    String groupName = _householdGroups.first.name;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => StatefulBuilder(
        builder: (dialogContext, setDialogState) => AlertDialog(
          backgroundColor: const Color(0xFF1E293B),
          title: const Text('New Household Member'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: nameController,
                autofocus: true,
                decoration: const InputDecoration(
                  labelText: 'Member name',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                value: groupName,
                decoration: const InputDecoration(
                  labelText: 'Context group',
                  border: OutlineInputBorder(),
                ),
                items: _householdGroups
                    .map((g) =>
                        DropdownMenuItem(value: g.name, child: Text(g.name)))
                    .toList(),
                onChanged: (v) =>
                    setDialogState(() => groupName = v ?? groupName),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext, false),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: () => Navigator.pop(dialogContext, true),
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.blueAccent,
                foregroundColor: Colors.white,
              ),
              child: const Text('Add'),
            ),
          ],
        ),
      ),
    );
    final name = nameController.text.trim();
    nameController.dispose();
    if (confirmed != true || !mounted || name.isEmpty) return;
    final group = _householdGroups.firstWhere((g) => g.name == groupName);
    if (group.members.any((m) => m.toLowerCase() == name.toLowerCase())) {
      return;
    }
    setState(() => group.members.add(name));
    _persist();
  }

  /// Opens the selected member's journal and lets them add entries.
  Future<void> _openJournal(String member) async {
    final controller = TextEditingController();
    await showDialog<void>(
      context: context,
      builder: (dialogContext) => StatefulBuilder(
        builder: (dialogContext, setDialogState) {
          final entries = _journals.entriesOf(member).reversed.toList();
          return AlertDialog(
            backgroundColor: const Color(0xFF1E293B),
            title: Text('$member — jrnl'),
            content: SizedBox(
              width: 420,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (entries.isEmpty)
                    const Text('No entries yet.',
                        style: TextStyle(color: Colors.grey, fontSize: 13))
                  else
                    ConstrainedBox(
                      constraints: const BoxConstraints(maxHeight: 220),
                      child: ListView(
                        shrinkWrap: true,
                        children: entries
                            .map((e) => ListTile(
                                  dense: true,
                                  contentPadding: EdgeInsets.zero,
                                  title: Text(e.text,
                                      style: const TextStyle(fontSize: 13)),
                                  subtitle: Text(_formatTime(e.at),
                                      style: const TextStyle(
                                          fontSize: 11, color: Colors.grey)),
                                ))
                            .toList(),
                      ),
                    ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: controller,
                    minLines: 1,
                    maxLines: 3,
                    decoration: const InputDecoration(
                      hintText: 'Write a jrnl entry...',
                      border: OutlineInputBorder(),
                      isDense: true,
                    ),
                  ),
                  const SizedBox(height: 12),
                  Align(
                    alignment: Alignment.centerRight,
                    child: ElevatedButton.icon(
                      onPressed: () {
                        _journals.add(member, controller.text);
                        controller.clear();
                        _persist();
                        setState(() {});
                        setDialogState(() {});
                      },
                      icon: const Icon(Icons.add, size: 16),
                      label: const Text('Add entry'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.blueAccent,
                        foregroundColor: Colors.white,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(dialogContext),
                child: const Text('Close'),
              ),
            ],
          );
        },
      ),
    );
    controller.dispose();
  }

  /// Recalibrates telemetry to baseline using the members' journals.
  void _runCheckup() {
    final journalMembers = _journals.members.length;
    final total = _journals.totalEntries;
    setState(() {
      _operational.resonance = 0.80;
      _operational.friction = 0.20;
      _operational.distance = 35.0;
      _operational.evaluate();
    });
    _addLog(
        "Check-up: telemetry recalibrated to baseline -> ${_operational.currentState} "
        "(resonance 0.80, friction 0.20). jrnl coverage: $total "
        "entr${total == 1 ? 'y' : 'ies'} across $journalMembers member(s).");
    _persist();
    setState(() {});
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

  // -- Filtered / sorted views --

  List<HouseholdGroup> get _filteredGroups {
    final groups = _householdGroups.where((g) {
      if (_householdGroupFilter == null || _householdGroupFilter == 'All') {
        return true;
      }
      return g.name == _householdGroupFilter;
    }).toList();
    groups.sort((a, b) => _householdSort == _HouseholdSort.count
        ? b.count.compareTo(a.count)
        : a.name.compareTo(b.name));
    return groups;
  }

  List<MapEntry<HouseholdGroup, String>> get _filteredMembers {
    final q = _householdSearch.toLowerCase();
    return _filteredGroups
        .expand((g) => g.members.map((m) => MapEntry(g, m)))
        .where((e) => q.isEmpty || e.value.toLowerCase().contains(q))
        .toList();
  }

  Map<String, double> get _sortedResonant {
    final entries = _resonantVariables.entries.toList();
    entries.sort((a, b) => _resonantSort == _ResonantSort.valueDesc
        ? b.value.compareTo(a.value)
        : a.key.compareTo(b.key));
    return Map.fromEntries(entries);
  }

  List<String> get _filteredLogs {
    final q = _logFilter.toLowerCase();
    final logs = _activityLogs
        .where((l) => q.isEmpty || l.toLowerCase().contains(q))
        .toList();
    return _logSortNewest ? logs : logs.reversed.toList();
  }

  // -- Global chart search --

  bool _matches(String text) {
    final q = _globalQuery.trim().toLowerCase();
    return q.isEmpty || text.toLowerCase().contains(q);
  }

  Map<String, double> get _searchResonant => Map.fromEntries(
      _sortedResonant.entries.where((e) => _matches(e.key)).toList());

  List<HouseholdGroup> get _searchGroups =>
      _filteredGroups.where((g) => _matches(g.name)).toList();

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
            LayoutBuilder(
              builder: (context, constraints) {
                final narrow = constraints.maxWidth < 800;
                final leftColumn = Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _buildControlCard(),
                    const SizedBox(height: 20),
                    _buildHouseholdCard(),
                    const SizedBox(height: 20),
                    MeshNetworkPanel(
                      registry: _meshRegistry,
                      onChanged: () {
                        setState(() {});
                        _persist();
                      },
                      availableMembers:
                          (_householdGroups.expand((g) => g.members).toList()
                            ..sort()),
                    ),
                  ],
                );
                final logCard = SizedBox(
                  height: 460,
                  child: _buildLogTerminalCard(),
                );
                if (narrow) {
                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      leftColumn,
                      const SizedBox(height: 20),
                      logCard,
                    ],
                  );
                }
                return Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(flex: 1, child: leftColumn),
                    const SizedBox(width: 24),
                    Expanded(flex: 2, child: logCard),
                  ],
                );
              },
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
            Row(
              children: [
                Expanded(
                  child: TextField(
                    decoration: const InputDecoration(
                      isDense: true,
                      hintText: 'Filter members...',
                      prefixIcon: Icon(Icons.search, size: 18),
                      border: OutlineInputBorder(),
                      contentPadding:
                          EdgeInsets.symmetric(vertical: 8, horizontal: 12),
                    ),
                    style: const TextStyle(fontSize: 13),
                    onChanged: (v) => setState(() => _householdSearch = v),
                  ),
                ),
                const SizedBox(width: 8),
                DropdownButton<String>(
                  value: _householdGroupFilter ?? 'All',
                  dropdownColor: const Color(0xFF1E293B),
                  isDense: true,
                  items: ['All', ..._householdGroups.map((g) => g.name)]
                      .map((n) => DropdownMenuItem<String>(
                            value: n,
                            child: Text(n,
                                style: const TextStyle(fontSize: 12)),
                          ))
                      .toList(),
                  onChanged: (v) =>
                      setState(() => _householdGroupFilter = v),
                ),
                const SizedBox(width: 4),
                IconButton(
                  icon: Icon(
                    _householdSort == _HouseholdSort.name
                        ? Icons.sort_by_alpha
                        : Icons.format_list_numbered,
                    size: 18,
                  ),
                  tooltip: _householdSort == _HouseholdSort.name
                      ? 'Sort: A–Z'
                      : 'Sort: by count',
                  onPressed: () => setState(() => _householdSort =
                      _householdSort == _HouseholdSort.name
                          ? _HouseholdSort.count
                          : _HouseholdSort.name),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Wrap(
              spacing: 8.0,
              runSpacing: 8.0,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                OutlinedButton.icon(
                  onPressed: _addHouseholdMember,
                  icon: const Icon(Icons.person_add_alt_1, size: 16),
                  label: const Text('New Member'),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: Colors.blueAccent,
                    side: const BorderSide(color: Colors.blueAccent),
                    visualDensity: VisualDensity.compact,
                  ),
                ),
                OutlinedButton.icon(
                  onPressed: _runCheckup,
                  icon: const Icon(Icons.check_circle_outline, size: 16),
                  label: const Text('Check-up'),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: Colors.greenAccent,
                    side: const BorderSide(color: Colors.greenAccent),
                    visualDensity: VisualDensity.compact,
                  ),
                ),
                ChoiceChip(
                  label: const Text('Mesh', style: TextStyle(fontSize: 12)),
                  selected: _memberGrouping == _MemberGrouping.mesh,
                  onSelected: (_) => setState(
                      () => _memberGrouping = _MemberGrouping.mesh),
                ),
                ChoiceChip(
                  label: const Text('Context', style: TextStyle(fontSize: 12)),
                  selected: _memberGrouping == _MemberGrouping.context,
                  onSelected: (_) => setState(
                      () => _memberGrouping = _MemberGrouping.context),
                ),
              ],
            ),
            const SizedBox(height: 4),
            if (_memberGrouping == _MemberGrouping.context)
              _buildContextChips()
            else
              _buildMeshGroups(),
            if (_filteredMembers.isEmpty)
              const Padding(
                padding: EdgeInsets.only(top: 12),
                child: Text(
                  'No members match your filter.',
                  style: TextStyle(color: Colors.grey, fontSize: 13),
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _memberChip(HouseholdGroup group, String member, {String? suffix}) {
    return ActionChip(
      onPressed: () => _openJournal(member),
      avatar: Icon(Icons.menu_book, size: 14, color: group.color),
      label: Text(suffix == null ? member : '$member · $suffix'),
      backgroundColor: group.color.withOpacity(0.25),
      side: BorderSide(color: group.color.withOpacity(0.6)),
      labelStyle: const TextStyle(color: Colors.white),
    );
  }

  Widget _buildContextChips() {
    return Wrap(
      spacing: 8.0,
      runSpacing: 8.0,
      children: _filteredMembers.map((e) {
        final networks = _meshRegistry.networksOf(e.value);
        return _memberChip(e.key, e.value,
            suffix: networks.isEmpty ? null : networks.join(', '));
      }).toList(),
    );
  }

  Widget _meshSectionHeader(String name, int count, Color color) {
    return Padding(
      padding: const EdgeInsets.only(top: 10, bottom: 6),
      child: Row(
        children: [
          Icon(Icons.hub, size: 14, color: color),
          const SizedBox(width: 6),
          Text('$name ($count)',
              style: TextStyle(
                  fontSize: 12, fontWeight: FontWeight.bold, color: color)),
        ],
      ),
    );
  }

  Widget _buildMeshGroups() {
    final byNetwork = <String, List<MapEntry<HouseholdGroup, String>>>{};
    final unassigned = <MapEntry<HouseholdGroup, String>>[];
    for (final e in _filteredMembers) {
      final nets = _meshRegistry.networksOf(e.value);
      if (nets.isEmpty) {
        unassigned.add(e);
      } else {
        for (final n in nets) {
          byNetwork.putIfAbsent(n, () => []).add(e);
        }
      }
    }
    final sections = <Widget>[];
    for (final network in _meshRegistry.networks) {
      final members = byNetwork[network.name];
      if (members == null || members.isEmpty) continue;
      sections.add(
          _meshSectionHeader(network.name, members.length, Colors.blueAccent));
      sections.add(Wrap(
        spacing: 8.0,
        runSpacing: 8.0,
        children: members.map((e) => _memberChip(e.key, e.value)).toList(),
      ));
    }
    if (unassigned.isNotEmpty) {
      sections.add(_meshSectionHeader('No mesh', unassigned.length, Colors.grey));
      sections.add(Wrap(
        spacing: 8.0,
        runSpacing: 8.0,
        children: unassigned.map((e) => _memberChip(e.key, e.value)).toList(),
      ));
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: sections,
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
                Row(
                  children: [
                    IconButton(
                      icon: Icon(
                        _logSortNewest
                            ? Icons.arrow_downward
                            : Icons.arrow_upward,
                        size: 18,
                      ),
                      tooltip:
                          _logSortNewest ? 'Newest first' : 'Oldest first',
                      onPressed: () =>
                          setState(() => _logSortNewest = !_logSortNewest),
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
              ],
            ),
            const SizedBox(height: 10),
            TextField(
              decoration: const InputDecoration(
                isDense: true,
                hintText: 'Filter logs...',
                prefixIcon: Icon(Icons.search, size: 18),
                border: OutlineInputBorder(),
                contentPadding:
                    EdgeInsets.symmetric(vertical: 8, horizontal: 12),
              ),
              style: const TextStyle(fontSize: 13),
              onChanged: (v) => setState(() => _logFilter = v),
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
                child: _filteredLogs.isEmpty
                    ? const Center(
                        child: Text(
                          'No logs match your filter.',
                          style: TextStyle(color: Colors.grey, fontSize: 13),
                        ),
                      )
                    : ListView.builder(
                        itemCount: _filteredLogs.length,
                        itemBuilder: (context, index) {
                          return Padding(
                            padding: const EdgeInsets.symmetric(vertical: 4.0),
                            child: Text(
                              _filteredLogs[index],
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
        const SizedBox(width: 16),
        SizedBox(
          width: 260,
          child: TextField(
            decoration: const InputDecoration(
              isDense: true,
              hintText: 'Search data points...',
              prefixIcon: Icon(Icons.search, size: 18),
              border: OutlineInputBorder(),
              contentPadding:
                  EdgeInsets.symmetric(vertical: 8, horizontal: 12),
            ),
            style: const TextStyle(fontSize: 13),
            onChanged: (v) => setState(() => _globalQuery = v),
          ),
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
          _chartOrEmpty(
            _searchResonant.isNotEmpty,
            ResonantBarChart(data: _searchResonant),
          ),
          actions: IconButton(
            icon: Icon(
              _resonantSort == _ResonantSort.name
                  ? Icons.sort_by_alpha
                  : Icons.sort,
              size: 18,
            ),
            tooltip:
                _resonantSort == _ResonantSort.name ? 'Sort: A–Z' : 'Sort: by value',
            onPressed: () => setState(() => _resonantSort =
                _resonantSort == _ResonantSort.name
                    ? _ResonantSort.valueDesc
                    : _ResonantSort.name),
          ),
        ),
        _buildChartCard(
          'Operational State',
          'Suit telemetry — ${_operational.currentState}',
          OperationalBarChart(metrics: _operational, query: _globalQuery),
        ),
        _buildChartCard(
          'Household Distribution',
          'Members per context group',
          _chartOrEmpty(
            _searchGroups.isNotEmpty,
            HouseholdPieChart(groups: _searchGroups),
          ),
        ),
        _buildChartCard(
          'Event Activity',
          'Cumulative stream events over time',
          ActivityLineChart(spots: _activityHistory),
        ),
      ],
    );
  }

  Widget _chartOrEmpty(bool hasData, Widget chart) {
    if (hasData) return chart;
    return const Center(
      child: Text(
        'No matching data points',
        style: TextStyle(color: Colors.grey, fontSize: 13),
      ),
    );
  }

  Widget _buildChartCard(String title, String subtitle, Widget chart,
      {Widget? actions}) {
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
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Flexible(
                    child: Text(
                      title,
                      style: const TextStyle(
                          fontSize: 15, fontWeight: FontWeight.bold),
                    ),
                  ),
                  if (actions != null) actions,
                ],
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
