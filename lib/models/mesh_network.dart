/// A named mesh network that household members can be added to.
class MeshNetwork {
  final String name;
  final List<String> members;

  MeshNetwork({required this.name, List<String>? members})
      : members = members ?? [];

  int get count => members.length;
}
