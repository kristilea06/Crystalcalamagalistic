import 'package:flutter/material.dart';
import 'package:fl_chart/fl_chart.dart';
import '../models/metrics.dart';

/// Pie chart of household member distribution across context groups,
/// with a compact legend.
class HouseholdPieChart extends StatelessWidget {
  final List<HouseholdGroup> groups;

  const HouseholdPieChart({super.key, required this.groups});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          flex: 3,
          child: PieChart(
            PieChartData(
              sections: groups
                  .map((g) => PieChartSectionData(
                        value: g.count.toDouble(),
                        color: g.color,
                        title: '${g.count}',
                        radius: 46,
                        titleStyle: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.bold,
                          color: Colors.white,
                        ),
                      ))
                  .toList(),
              sectionsSpace: 2,
              centerSpaceRadius: 28,
            ),
          ),
        ),
        Expanded(
          flex: 2,
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: groups
                .map((g) => Padding(
                      padding: const EdgeInsets.symmetric(vertical: 2),
                      child: Row(
                        children: [
                          Container(
                            width: 10,
                            height: 10,
                            decoration: BoxDecoration(
                              color: g.color,
                              shape: BoxShape.circle,
                            ),
                          ),
                          const SizedBox(width: 6),
                          Expanded(
                            child: Text(
                              '${g.name} (${g.count})',
                              style: const TextStyle(
                                fontSize: 10,
                                color: Colors.grey,
                              ),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ],
                      ),
                    ))
                .toList(),
          ),
        ),
      ],
    );
  }
}
