import 'package:flutter/material.dart';
import '../models/mesh_network.dart';

/// Lets the user create mesh networks and assign household members to a
/// chosen network.
class MeshNetworkPanel extends StatefulWidget {
  final MeshNetworkRegistry registry;
  final List<String> availableMembers;
  final VoidCallback? onChanged;

  const MeshNetworkPanel({
    super.key,
    required this.registry,
    required this.availableMembers,
    this.onChanged,
  });

  @override
  State<MeshNetworkPanel> createState() => _MeshNetworkPanelState();
}

class _MeshNetworkPanelState extends State<MeshNetworkPanel> {
  final TextEditingController _nameController = TextEditingController();
  String? _selected;
  String? _memberToAssign;

  /// Falls back to the first network so a restored registry shows its members.
  String? get _activeNetworkName =>
      _selected ??
      (widget.registry.isEmpty ? null : widget.registry.networks.first.name);

  MeshNetwork? get _selectedNetwork =>
      widget.registry.byName(_activeNetworkName);

  /// Members of the household not yet assigned to the chosen network.
  List<String> get _assignableMembers {
    final network = _selectedNetwork;
    if (network == null) return widget.availableMembers;
    return widget.availableMembers
        .where((m) => !network.members.contains(m))
        .toList();
  }

  /// Rebuilds this panel and notifies the dashboard so member chips refresh.
  void _changed() {
    setState(() {});
    widget.onChanged?.call();
  }

  void _createNetwork() {
    if (!widget.registry.createNetwork(_nameController.text)) return;
    _selected = _nameController.text.trim();
    _memberToAssign = null;
    _nameController.clear();
    _changed();
  }

  void _assignMember() {
    final member = _memberToAssign;
    final network = _selectedNetwork;
    if (member == null || network == null) return;
    widget.registry.assign(network.name, member);
    _memberToAssign = null;
    _changed();
  }

  void _unassignMember(String member) {
    final network = _selectedNetwork;
    if (network == null) return;
    widget.registry.unassign(network.name, member);
    _changed();
  }

  @override
  void dispose() {
    _nameController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final network = _selectedNetwork;
    final assignable = _assignableMembers;
    return Card(
      color: const Color(0xFF1E293B),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: Padding(
        padding: const EdgeInsets.all(20.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Mesh Networks',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 10),
            const Text(
              'Create a network, then assign household members to it.',
              style: TextStyle(color: Colors.grey, fontSize: 13),
            ),
            const SizedBox(height: 15),
            Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _nameController,
                    decoration: const InputDecoration(
                      isDense: true,
                      hintText: 'New mesh network name...',
                      border: OutlineInputBorder(),
                      contentPadding:
                          EdgeInsets.symmetric(vertical: 8, horizontal: 12),
                    ),
                    style: const TextStyle(fontSize: 13),
                    onSubmitted: (_) => _createNetwork(),
                  ),
                ),
                const SizedBox(width: 8),
                ElevatedButton.icon(
                  onPressed: _createNetwork,
                  icon: const Icon(Icons.add, size: 18),
                  label: const Text('Create'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.blueAccent,
                    foregroundColor: Colors.white,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 15),
            if (widget.registry.isEmpty)
              const Text(
                'No mesh networks yet — create one above.',
                style: TextStyle(color: Colors.grey, fontSize: 13),
              )
            else ...[
              Row(
                children: [
                  const Text('Network:',
                      style: TextStyle(color: Colors.grey, fontSize: 13)),
                  const SizedBox(width: 8),
                  DropdownButton<String>(
                    value: _activeNetworkName,
                    dropdownColor: const Color(0xFF1E293B),
                    isDense: true,
                    items: widget.registry.networks
                        .map((n) => DropdownMenuItem<String>(
                              value: n.name,
                              child: Text('${n.name} (${n.count})',
                                  style: const TextStyle(fontSize: 12)),
                            ))
                        .toList(),
                    onChanged: (v) => setState(() {
                      _selected = v;
                      _memberToAssign = null;
                    }),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              if (assignable.isEmpty)
                const Text(
                  'Every household member is assigned to this network.',
                  style: TextStyle(color: Colors.grey, fontSize: 13),
                )
              else
                Row(
                  children: [
                    Expanded(
                      child: DropdownButton<String>(
                        value: _memberToAssign,
                        isExpanded: true,
                        dropdownColor: const Color(0xFF1E293B),
                        hint: const Text(
                          'Select a household member...',
                          style: TextStyle(fontSize: 13, color: Colors.grey),
                        ),
                        items: assignable
                            .map((m) => DropdownMenuItem<String>(
                                  value: m,
                                  child: Text(m,
                                      style: const TextStyle(fontSize: 13)),
                                ))
                            .toList(),
                        onChanged: (v) =>
                            setState(() => _memberToAssign = v),
                      ),
                    ),
                    const SizedBox(width: 8),
                    ElevatedButton.icon(
                      onPressed:
                          _memberToAssign == null ? null : _assignMember,
                      icon: const Icon(Icons.link, size: 18),
                      label: const Text('Assign'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.blueAccent,
                        foregroundColor: Colors.white,
                      ),
                    ),
                  ],
                ),
              const SizedBox(height: 14),
              Text(
                'Assigned members (${network?.count ?? 0}):',
                style: const TextStyle(color: Colors.grey, fontSize: 13),
              ),
              const SizedBox(height: 8),
              if (network == null || network.members.isEmpty)
                const Text(
                  'No members assigned yet.',
                  style: TextStyle(color: Colors.grey, fontSize: 13),
                )
              else
                Wrap(
                  spacing: 8.0,
                  runSpacing: 8.0,
                  children: network.members
                      .map((m) => Chip(
                            label: Text(m),
                            onDeleted: () => _unassignMember(m),
                            deleteIcon: const Icon(Icons.close, size: 16),
                            backgroundColor:
                                Colors.blueAccent.withOpacity(0.25),
                            side: const BorderSide(color: Colors.blueAccent),
                            labelStyle: const TextStyle(color: Colors.white),
                          ))
                      .toList(),
                ),
            ],
          ],
        ),
      ),
    );
  }
}
