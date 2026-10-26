/// A named mesh network with the household members assigned to it.
class MeshNetwork {
  final String name;
  final List<String> members;

  MeshNetwork({required this.name, List<String>? members})
      : members = members ?? [];

  int get count => members.length;
}

/// Data structure holding every mesh network and its member assignments.
class MeshNetworkRegistry {
  final List<MeshNetwork> _networks = [];

  List<MeshNetwork> get networks => List.unmodifiable(_networks);

  bool get isEmpty => _networks.isEmpty;

  /// Creates a network named [name]. Returns false for a blank or duplicate
  /// name.
  bool createNetwork(String name) {
    final trimmed = name.trim();
    if (trimmed.isEmpty || byName(trimmed) != null) return false;
    _networks.add(MeshNetwork(name: trimmed));
    return true;
  }

  MeshNetwork? byName(String? name) {
    if (name == null) return null;
    for (final network in _networks) {
      if (network.name == name) return network;
    }
    return null;
  }

  /// Assigns [member] to the network named [networkName]. Returns false when
  /// the network is unknown or the member is already assigned.
  bool assign(String networkName, String member) {
    final network = byName(networkName);
    if (network == null || network.members.contains(member)) return false;
    network.members.add(member);
    return true;
  }

  /// Removes [member] from the network named [networkName]. Returns false when
  /// the network is unknown or the member was not assigned.
  bool unassign(String networkName, String member) {
    final network = byName(networkName);
    if (network == null) return false;
    return network.members.remove(member);
  }

  /// Names of the networks [member] is assigned to.
  List<String> networksOf(String member) => _networks
      .where((network) => network.members.contains(member))
      .map((network) => network.name)
      .toList();
}
