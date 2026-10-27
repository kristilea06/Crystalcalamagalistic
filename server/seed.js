export function seedHikes() {
  const now = new Date().toISOString();
  return [
    {
      id: 'h_seed_clouds_rest',
      title: 'Clouds Rest via Sunrise Lakes',
      date: '2026-09-14',
      location: 'Yosemite National Park, CA',
      distanceKm: 22.5,
      elevationGainM: 1380,
      durationMin: 505,
      difficulty: 'Hard',
      notes:
        'Started before dawn from the Tenaya Lake trailhead and had the summit ridge to myself until nine. The granite slabs above Sunrise Lakes were slick with morning dew, so the last mile took longer than planned. Clear views all the way to Half Dome — worth every switchback.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'h_seed_fern_canyon',
      title: 'Fern Canyon Loop',
      date: '2026-08-30',
      location: 'Prairie Creek Redwoods, CA',
      distanceKm: 7.2,
      elevationGainM: 120,
      durationMin: 135,
      difficulty: 'Easy',
      notes:
        'Fifty-foot fern walls, a creek running straight through the canyon floor, and elk grazing at the trailhead on the way out. Bring shoes you do not mind soaking.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'h_seed_mount_tam',
      title: 'Mount Tamalpais: Steep Ravine to Pantoll',
      date: '2026-07-19',
      location: 'Marin County, CA',
      distanceKm: 14.8,
      elevationGainM: 640,
      durationMin: 265,
      difficulty: 'Moderate',
      notes:
        'Fog poured over the ridge the whole morning and never quite burned off. The ladder section on Steep Ravine was busy with families, so I took the Dipsea cutoff on the way back for quiet.',
      createdAt: now,
      updatedAt: now,
    },
  ];
}
