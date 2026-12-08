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
      description:
        'A long, unrelenting climb from Tenaya Lake to one of the best granite viewpoints in the park. The trail gains most of its height on shaded switchbacks before opening onto bare slabs above Sunrise Lakes, where the route is marked by cairns and the drop on either side is sudden. Start before sunrise — the summit ridge is narrow, exposed and crowded by mid-morning.',
      notes:
        'Started before dawn from the Tenaya Lake trailhead and had the summit ridge to myself until nine. The granite slabs above Sunrise Lakes were slick with morning dew, so the last mile took longer than planned. Clear views all the way to Half Dome — worth every switchback.',
      itinerary: [
        { time: '5:15 AM', name: 'Tenaya Lake trailhead', note: 'Headlamp start, cold and still.' },
        { time: '7:40 AM', name: 'Sunrise Lakes', note: 'Water refill; the slabs begin just past the upper lake.' },
        { time: '9:05 AM', name: 'Clouds Rest summit', note: 'Half Dome, the valley and the Sierra crest in one sweep.' },
        { time: '12:30 PM', name: 'Back at Tenaya Lake', note: 'Long, hot descent — carry more water than you think.' },
      ],
      route: {
        points: [
          [37.8327, -119.4649],
          [37.8296, -119.4692],
          [37.8251, -119.4738],
          [37.8202, -119.4791],
          [37.8153, -119.4837],
          [37.8098, -119.4871],
          [37.8041, -119.4895],
          [37.7962, -119.4903],
          [37.7855, -119.4889],
          [37.7752, -119.4894],
          [37.7676, -119.4896],
        ],
        distanceKm: 22.5,
        ascentM: 1380,
        sourcePoints: 4210,
      },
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
      description:
        'A short loop through a canyon whose fifty-foot walls are covered in five species of fern. The creek runs straight down the canyon floor, so the walking is wet and the light is green; Roosevelt elk often graze the meadow at the trailhead.',
      notes:
        'Fifty-foot fern walls, a creek running straight through the canyon floor, and elk grazing at the trailhead on the way out. Bring shoes you do not mind soaking.',
      itinerary: [
        { time: '9:00 AM', name: 'Elk Prairie trailhead', note: 'Elk in the meadow — keep your distance.' },
        { time: '9:35 AM', name: 'Canyon floor', note: 'Boardwalks end; expect ankle-deep water.' },
        { time: '10:50 AM', name: 'Ridge return', note: 'Climbs out through spruce and back along the road.' },
      ],
      route: {
        points: [
          [41.4052, -124.0671],
          [41.4038, -124.0698],
          [41.4021, -124.0724],
          [41.4006, -124.0741],
          [41.4014, -124.0712],
          [41.4032, -124.0689],
          [41.4052, -124.0671],
        ],
        distanceKm: 7.2,
        ascentM: 120,
        sourcePoints: 980,
      },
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
      description:
        'Redwood ravine, a wooden ladder bolted to the rock and a ridge that looks straight down the coast. The climb out of Steep Ravine is the steepest part; after Pantoll the trail rolls through open grassland with the ocean on one side and the bay on the other.',
      notes:
        'Fog poured over the ridge the whole morning and never quite burned off. The ladder section on Steep Ravine was busy with families, so I took the Dipsea cutoff on the way back for quiet.',
      itinerary: [
        { time: '7:45 AM', name: 'Steep Ravine trailhead', note: 'Fog and wet wooden steps from the first switchback.' },
        { time: '8:30 AM', name: 'The ladder', note: 'Short, steep and slippery when damp.' },
        { time: '9:15 AM', name: 'Pantoll ranger station', note: 'Water and toilets; the ridge section starts here.' },
        { time: '11:10 AM', name: 'Coast view spur', note: 'Clear enough for a look down to Stinson Beach.' },
      ],
      route: {
        points: [
          [37.9056, -122.6111],
          [37.9048, -122.6083],
          [37.9041, -122.6058],
          [37.9033, -122.6035],
          [37.9028, -122.6019],
          [37.9042, -122.6015],
        ],
        distanceKm: 14.8,
        ascentM: 640,
        sourcePoints: 2140,
      },
      createdAt: now,
      updatedAt: now,
    },
  ];
}
