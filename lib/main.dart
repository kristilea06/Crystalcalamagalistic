import 'package:flutter/material.dart';
import 'login_page.dart';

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
      home: const LoginPage(),
    );
  }
}
