import 'package:flutter/material.dart';
import '../models/mesh_network.dart';

/// Lets the user create a named mesh network, then add household members to it.
class MeshNetworkPanel extends StatefulWidget {
  final List<String> availableMembers;

  const MeshNetworkPanel({super.key, required this.availableMembers});

  @override
  State<MeshNetworkPanel> createState() => _MeshNetworkPanelState();
}

class _MeshNetworkPanelState extends State<MeshNetworkPanel> {
  final List<MeshNetwork> _networks = [];
  final TextEditingController _nameController = TextEditingController();
  String? _selected;

  MeshNetwork? get _selectedNetwork {
    if (_selected == null) return null;
    for (final n in _networks) {
      if (n.name == _selected) return n;
    }
    return null;
  }

  void _createNetwork() {
    final name = _nameController.text.trim();
    if (name.isEmpty || _networks.any((n) => n.name == name)) return;
    setState(() {
      _networks.add(MeshNetwork(name: name));
      _selected = name;
      _nameController.clear();
    });
  }

  void _toggleMember(String member) {
    final net = _selectedNetwork;
    if (net == null) return;
    setState(() {
      if (net.members.contains(member)) {
        net.members.remove(member);
      } else {
        net.members.add(member);
      }
    });
  }

  @override
  void dispose() {
    _nameController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final net = _selectedNetwork;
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
              'Create a network, then add household members to it.',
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
            if (_networks.isEmpty)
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
                    value: _selected,
                    dropdownColor: const Color(0xFF1E293B),
                    isDense: true,
                    items: _networks
                        .map((n) => DropdownMenuItem<String>(
                              value: n.name,
                              child: Text('${n.name} (${n.count})',
                                  style: const TextStyle(fontSize: 12)),
                            ))
                        .toList(),
                    onChanged: (v) => setState(() => _selected = v),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              const Text(
                'Tap a member to add or remove them from this network:',
                style: TextStyle(color: Colors.grey, fontSize: 12),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8.0,
                runSpacing: 8.0,
                children: widget.availableMembers.map((m) {
                  final selected = net?.members.contains(m) ?? false;
                  return FilterChip(
                    label: Text(m),
                    selected: selected,
                    onSelected: (_) => _toggleMember(m),
                    selectedColor: Colors.blueAccent.withOpacity(0.35),
                    checkmarkColor: Colors.white,
                    labelStyle: const TextStyle(color: Colors.white),
                    side: BorderSide(
                      color: selected
                          ? Colors.blueAccent
                          : const Color(0x66FFFFFF),
                    ),
                  );
                }).toList(),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
