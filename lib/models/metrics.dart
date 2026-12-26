import 'package:flutter/material.dart';

/// A household context group injected into the simulation's message metadata.
class HouseholdGroup {
  final String name;
  final List<String> members;
  final Color color;

  const HouseholdGroup({
    required this.name,
    required this.members,
    required this.color,
  });

  int get count => members.length;

  Map<String, dynamic> toJson() => {
        'name': name,
        'members': members,
        'color': color.value,
      };

  factory HouseholdGroup.fromJson(Map<String, dynamic> json) => HouseholdGroup(
        name: json['name'] as String? ?? 'Group',
        members: List<String>.from(json['members'] as List? ?? const []),
        color: Color(json['color'] as int? ?? 0xFF60A5FA),
      );
}

/// Live operational telemetry for the suit, mirroring the
/// `IntegratedBeingSuit` model in `beingsuit`.
class OperationalMetrics {
  double resonance; // 0..1 — variable_resonance
  double friction; // 0..1 — variable_friction
  double distance; // 0..50 — variable_distance
  String currentState;

  OperationalMetrics({
    this.resonance = 0.80,
    this.friction = 0.20,
    this.distance = 35.0,
    this.currentState = 'BASELINE_DRIFT',
  });

  /// Rationalizes the physical/mental variables into a behavioral state,
  /// matching `evaluate_behavioral_states()` in the Python model.
  void evaluate() {
    if (resonance > 0.75 && distance < 35.0) {
      currentState = 'DEEP_SYNCHRONIZATION';
    } else if (friction > 0.65) {
      currentState = 'HIGH_FRICTION_GUARD';
    } else {
      currentState = 'BASELINE_DRIFT';
    }
  }

  /// Normalized distance for charting on a 0..1 axis.
  double get distanceNormalized => (distance / 50).clamp(0.0, 1.0);
}
