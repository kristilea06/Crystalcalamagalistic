/**
 * The trip plan is a single, owner-editable document — the "field book" page.
 * Images are fixed assets shipped with the app, so they are never taken from
 * the request body; everything else is rebuilt from validated fields.
 */

export function defaultPlan() {
  return {
    series: 'Heirloom Monograph · Starter Edition',
    issue: 'No. 01 — Texas',
    kicker: 'A quiet field book for one',
    title: 'Lake Houston',
    subtitle: '3 Days Solo',
    dates: 'Dec 12–14, 2026',
    standfirst:
      'Carried light. Hung, not trenched. Cooked hot. A first solo trip, kept close to home on purpose.',
    tags: ['3 Days', 'Solo', 'Hammock Tent', 'Wood Stove', 'Hot Meals'],
    badges: [
      'First hang: Plan A, Peach Creek Trailhead',
      'Stove: Small Wood Burning Stove, No Fuel Kit, No Canister',
    ],
    heroImage: '/plan/boardwalk.webp',
    why: {
      eyebrow: '02 · Why start here',
      heading: 'Close to home,',
      headingAccent: 'on purpose.',
      paragraphs: [
        'Lake Houston was chosen because it lets the trip stay small. Three days alone is enough to learn the hammock, the stove, and the rhythm of a solo camp — without turning the first test into a long route.',
        'The plan is deliberately quiet: arrive, hang early, walk the marked trail, cook hot meals, and pack out clean. Confidence here is not about distance. It is about knowing the kit works before it is asked to do more.',
      ],
      asideTitle: 'Solo does not mean unshared.',
      aside:
        'Solo means: share the plan. Share the hang spots. Check in in the morning and again in the evening.',
      caption: '',
      image: '',
    },
    itinerary: {
      eyebrow: 'Itinerary · Three days',
      heading: 'The three',
      headingAccent: 'days, in order.',
      lead: 'Short miles. Early hangs. Hot food. The itinerary is built so nothing has to be rushed to work.',
      planNote:
        'Big Thicket 3-Day Plan, Dec 12–14, 2026, 1 Solo Hiker, Mid-Dec Temps 35°F–50°F Nights, 50s–60s Days.',
      planTags: [
        'Single Trailhead Carry',
        '0 Resupplies',
        'Zero-Cook Lunches',
        'Wood Stove · No Canister',
      ],
      days: [
        {
          no: '01',
          date: 'Dec 12',
          title: 'Arrive and First Hang, Plan A Peach Creek Trailhead, Night 1 Hang',
          miles: '2 to 3 miles · Hang early',
          body: 'Start at the main entrance, 25840 FM 1485, New Caney, TX. Hike 2 to 3 miles to Peach Creek Trailhead on Wilderness Rd. Hang the hammock close to the trailhead and close to the car for easy bail on night one. Hang early, test the straps and tarp. Cook the stove outside the hammock and tarp on flat ground, never inside a closed tent.',
          image: '/plan/boardwalk.webp',
          imageAlt: 'Forest boardwalk, first hang',
          meals: [
            { label: 'Breakfast', value: 'Pepperoni & Sharp Cheddar Scramble' },
            { label: 'Lunch', value: 'Tortilla Charcuterie Roll-Ups (Pepperoni, Cheddar & Crisp Apple)' },
            { label: 'Dinner', value: 'Kielbasa, Onion & Bell Pepper Skillet Tacos' },
            { label: 'Snacks', value: 'Crisp apple slices with cheddar' },
          ],
          note: 'Day 1 is the skillet-taco night — brown the kielbasa first, then the onions and peppers.',
          stove: 'Wood Stove · 2 Cooks · Allow extra time to build fire · No canister to warm',
        },
        {
          no: '02',
          date: 'Dec 13',
          title:
            'Night 2 Hang at Peach Creek Overlook, with Peach Creek Beach as Alt if Overlook is taken',
          miles: '4 to 5 miles · Stay marked',
          body: 'The full day is 4 to 5 miles on the marked trail. Night 2 Hang is at Peach Creek Overlook. If the Overlook is taken, use Peach Creek Beach as Alt. Carry extra water and filter as you go. The pace is steady, not fast — enough time to notice the water, the pines, and what still needs adjusting before the last night.',
          image: '',
          imageAlt: '',
          meals: [
            { label: 'Breakfast', value: 'Kielbasa & Potato Hash with Scrambled Eggs' },
            { label: 'Lunch', value: 'Cheddar & Apple Pita Pockets with Pepperoni Chunks' },
            {
              label: 'Dinner',
              value: 'Crisp Kielbasa & Pepperoni Skillet with Melted Cheddar + Cinnamon Apples',
            },
            { label: 'Snacks', value: 'Crisp apple slices with cheddar' },
          ],
          note: 'Day 2 is the hash-and-skillet night — thin potatoes, lid on, then eggs low and slow.',
          stove: 'Wood Stove · 2 Cooks · Allow extra time to build fire · No canister to warm',
        },
        {
          no: '03',
          date: 'Dec 14',
          title: 'Pack Out',
          miles: 'Short morning walk · Leave no trace · No hang',
          body: 'A short morning walk closes the trip. Day 03 is Pack Out, no hang. Break camp slowly, check the hang site twice, and leave no trace. The last meal on trail is simple; the first cheap hot meal in town comes after pack out, earned and unhurried.',
          image: '',
          imageAlt: '',
          meals: [
            {
              label: 'Breakfast',
              value: 'Grand Finale Cheesy Scrambled Eggs with Warm Tortillas & Apple Slices',
            },
            { label: 'Lunch', value: 'Trail Summit Lunch: Pepperoni, Sharp Cheddar & Crisp Apple Board' },
            { label: 'Dinner', value: 'Trailhead Hike-Out Town Victory Dinner' },
          ],
          note: 'Day 3 is the grand finale — one short wood-stove cook, then a town victory dinner.',
          stove: 'Wood Stove · 1 Cook · Allow extra time to build fire · No canister to warm',
        },
      ],
    },
    shopping: {
      eyebrow: 'Shopping · One shop',
      heading: 'Grocery list',
      lead: 'One simple shop, then no more thinking about food. Fresh ingredients carry all three days — warm, filling, and honest about the budget.',
      note: 'Single trailhead carry. Zero resupplies. Zero-cook lunches. Small wood burning stove — no fuel to buy.',
      footnote: 'No fuel canister to carry, no fuel cost — the small wood burning stove burns gathered wood.',
      totals: [
        { label: 'Food', value: '$36.88' },
        { label: 'Per day', value: '$12.29' },
        { label: 'Kit', value: '$10.00' },
        { label: 'Grand Total', value: '$46.88' },
      ],
      extras: [
        { label: 'Food weight', value: '7.91 lbs' },
        { label: 'Food plus kit', value: '8.66 lbs' },
      ],
      groups: [
        {
          title: 'Proteins & Dairy',
          items: [
            { name: '6 Fresh Large Eggs', value: '$2.10' },
            { name: '1 × 14 oz Kielbasa', value: '$4.50' },
            { name: '1 × 6 oz Pepperoni', value: '$3.75' },
            { name: '1 × 8 oz Extra-Sharp Cheddar', value: '$3.00' },
          ],
        },
        {
          title: 'Produce & Carbs',
          items: [
            { name: '3 Apples', value: '$3.00' },
            { name: '0.5 bag Baby Yellow Potatoes', value: '$1.75' },
            { name: '1 Sweet Yellow Onion', value: '$1.00' },
            { name: '1 Bell Pepper', value: '$1.25' },
            { name: '1 × 10-count Flour Tortillas', value: '$2.50' },
            { name: '0.5 pack Pita Pockets', value: '$1.50' },
          ],
        },
        {
          title: 'Fats & Seasonings',
          items: [
            { name: 'Butter', value: '$1.13' },
            { name: 'Olive Oil', value: '$2.25' },
            { name: 'Camp Seasoning', value: '$2.50' },
            { name: 'Red Pepper Flakes', value: '$2.50' },
            { name: 'Cinnamon & Brown Sugar', value: '$2.50' },
            { name: 'Coffee & Tea', value: '$1.05' },
            { name: 'Hot Cocoa', value: '$0.60' },
          ],
        },
        {
          title: 'Camp Kitchen',
          items: [
            { name: 'Ziplocs + Paper Towels', value: '$5.00' },
            { name: 'Camp Soap & Sponge', value: '$5.00' },
          ],
        },
      ],
    },
    prep: {
      eyebrow: 'Kitchen prep & wood stove',
      heading: 'Cook light on trail.',
      kitchen: [
        { name: 'Eggs', note: 'Keep eggs in a hard carton at the pack core. Do not wash farm eggs. Cook on low simmer. Pack out shells.' },
        { name: 'Kielbasa', note: 'Brown kielbasa first to render fat, then use that fat for onions and potatoes.' },
        { name: 'Cheddar', note: 'Keep cheddar wrapped in parchment + foil. Cut through the paper — not with dirty hands.' },
        { name: 'Onions & Peppers', note: 'Pre-dice onions and peppers at home. Use them on Days 1–2.' },
        { name: 'Potatoes', note: 'Slice potatoes ⅛ to ¼ inch thin. Par-steam with 2 tbsp water under the lid.' },
        { name: 'Apples', note: 'Pack apples on top. Pack out cores.' },
      ],
      stove: [
        'Gather only dead, downed wood, no live trees, no cutting standing trees.',
        'Gather wood before dark, keep a dry bundle under tarp for morning.',
        'Start small, twigs to sticks, then larger pieces, keep flame low for eggs.',
        'Use a lid / foil lid to cut cook time, same as before.',
        'Cook 200 feet from shelters and hammock, never inside closed tent or shelter, wood smoke needs open air.',
        'Let stove cool fully before packing, scatter cool ash away from water, pack out all foil and trash.',
        'If wood is wet after rain, use dry inner bark and fire starters, allow extra time for Day 2 potato hash.',
      ],
      leaveNoTrace: 'Cook 200 ft from shelters. Strain dishwater. Pack out all waste.',
    },
    gear: {
      eyebrow: 'Gear · Carried light',
      heading: 'Everything needed,',
      headingAccent: 'nothing extra.',
      caption: '',
      image: '',
      weights: [
        { label: 'Base Gear', value: '16.30 lbs' },
        { label: 'Water', value: '4.40 lbs' },
        { label: 'Food + Kit', value: '8.66 lbs' },
        { label: 'Total Loaded', value: '29.36 lbs' },
      ],
      count: '18 items · Base gear 16.30 lbs',
      items: [
        { name: 'Hammock + Tree Straps', value: '1.50 lbs' },
        { name: 'Bug Net', value: '0.75 lbs' },
        { name: 'Rainfly / Tarp', value: '1.25 lbs' },
        { name: 'Underquilt / Pad', value: '1.75 lbs' },
        { name: 'Top Quilt / Bag', value: '2.00 lbs' },
        { name: 'Pack Liner', value: '0.25 lbs' },
        { name: '2L CamelBak', value: '0.50 lbs' },
        { name: 'Small Wood Burning Stove + Lighter / Ferro Rod + Fire Starters', value: '0.35 lbs' },
        { name: 'Skillet / Pot + Spatula', value: '0.85 lbs' },
        { name: 'Water Filter', value: '0.25 lbs' },
        { name: 'Odor-Proof Food Bag', value: '0.35 lbs' },
        { name: 'Dry Sleep Base Layer', value: '0.75 lbs' },
        { name: 'Wool Socks', value: '0.35 lbs' },
        { name: 'Beanie + Puffy', value: '1.00 lbs' },
        { name: 'Rain Shell + Outfit', value: '0.60 lbs' },
        { name: '40–50L Backpack', value: '2.00 lbs' },
        { name: 'Headlamp / Map / Phone / Power Bank', value: '0.85 lbs' },
        { name: 'First-Aid / Tick Kit / Trowel', value: '0.95 lbs' },
      ],
      footnote: 'Weigh your wood stove at home — weight shown is for isobutane stove from sheet.',
      notes: [
        'Hang before 4 pm dusk. Sunset ~5:15 pm mid-Dec.',
        'Never sleep in damp trail clothes.',
        'Hang food from raccoons & hogs.',
      ],
    },
    safety: {
      eyebrow: 'Solo safety',
      heading: 'A firm plan',
      headingAccent: 'is a kind plan.',
      items: [
        'Share exact hang spots and check in times with one person.',
        'Check forecast before you go.',
        'Do not swim alone at night.',
        'Set a firm turn back time each day.',
      ],
      skin: {
        title: 'Skin note',
        body: 'Salicylic acid is for thick callus only — not for open blisters or broken skin. It increases sun sensitivity, so use sunscreen in the day.',
        tags: ['Callus only', 'Not on broken skin', 'Sunscreen by day'],
        footer: 'When in doubt, leave the skin alone and let it heal.',
      },
    },
    epilogue: {
      eyebrow: 'Epilogue',
      quote:
        '“I started alone at Lake Houston — carried light, hung, not trenched, and cooked hot.”',
      body: 'That is the whole starter story: a short route, a working kit, and a quiet return. The longer route can wait. This one was for learning how to begin.',
      footerLeft: 'Lake Houston · 3 Days Solo · Starter Edition',
      footerRight: 'Paper · Brass · Moss · Hot Meals',
      image: '',
    },
  };
}

// --- validation -------------------------------------------------------------

function text(value, max) {
  const result = String(value ?? '').trim();
  return result.length > max ? result.slice(0, max) : result;
}

function stringList(value, maxItems, maxLength) {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, maxItems)
    .map((item) => text(item, maxLength))
    .filter(Boolean);
}

function pairs(value, maxItems, maxName, maxValue, nameKey = 'name') {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, maxItems)
    .map((item) => ({ [nameKey]: text(item?.[nameKey], maxName), value: text(item?.value, maxValue) }))
    .filter((item) => item[nameKey] || item.value);
}

function paragraphs(value, maxParagraphs) {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, maxParagraphs)
    .map((item) => text(item, 1200))
    .filter(Boolean);
}

/**
 * Rebuilds the plan from known fields only. The images ship with the app, so
 * they are carried over from `existing` rather than trusted from the client.
 */
export function parsePlan(body, existing) {
  if (!body || typeof body !== 'object') {
    return { errors: { plan: 'Send the plan as an object.' } };
  }

  const base = existing || defaultPlan();
  const days = Array.isArray(body.itinerary?.days) ? body.itinerary.days : [];
  const groups = Array.isArray(body.shopping?.groups) ? body.shopping.groups : [];

  const value = {
    series: text(body.series, 80),
    issue: text(body.issue, 80),
    kicker: text(body.kicker, 120),
    title: text(body.title, 80),
    subtitle: text(body.subtitle, 80),
    dates: text(body.dates, 60),
    standfirst: text(body.standfirst, 400),
    tags: stringList(body.tags, 8, 40),
    badges: stringList(body.badges, 4, 120),
    heroImage: base.heroImage,
    why: {
      eyebrow: text(body.why?.eyebrow, 80),
      heading: text(body.why?.heading, 120),
      headingAccent: text(body.why?.headingAccent, 120),
      paragraphs: paragraphs(body.why?.paragraphs, 6),
      asideTitle: text(body.why?.asideTitle, 120),
      aside: text(body.why?.aside, 400),
      caption: text(body.why?.caption, 120),
      image: base.why.image,
    },
    itinerary: {
      eyebrow: text(body.itinerary?.eyebrow, 80),
      heading: text(body.itinerary?.heading, 80),
      headingAccent: text(body.itinerary?.headingAccent, 80),
      lead: text(body.itinerary?.lead, 400),
      planNote: text(body.itinerary?.planNote, 400),
      planTags: stringList(body.itinerary?.planTags, 6, 60),
      days: days.slice(0, 10).map((day, index) => ({
        no: text(day?.no, 4) || String(index + 1).padStart(2, '0'),
        date: text(day?.date, 40),
        title: text(day?.title, 160),
        miles: text(day?.miles, 80),
        body: text(day?.body, 1600),
        image: base.itinerary.days[index]?.image || '',
        imageAlt: text(day?.imageAlt, 120) || base.itinerary.days[index]?.imageAlt || '',
        meals: pairs(day?.meals, 6, 40, 200, 'label'),
        note: text(day?.note, 400),
        stove: text(day?.stove, 200),
      })),
    },
    shopping: {
      eyebrow: text(body.shopping?.eyebrow, 80),
      heading: text(body.shopping?.heading, 80),
      lead: text(body.shopping?.lead, 600),
      note: text(body.shopping?.note, 400),
      footnote: text(body.shopping?.footnote, 400),
      totals: pairs(body.shopping?.totals, 8, 60, 40, 'label'),
      extras: pairs(body.shopping?.extras, 8, 60, 40, 'label'),
      groups: groups.slice(0, 12).map((group) => ({
        title: text(group?.title, 80),
        items: pairs(group?.items, 40, 120, 40),
      })),
    },
    prep: {
      eyebrow: text(body.prep?.eyebrow, 80),
      heading: text(body.prep?.heading, 80),
      kitchen: pairs(body.prep?.kitchen, 20, 60, 400),
      stove: stringList(body.prep?.stove, 20, 400),
      leaveNoTrace: text(body.prep?.leaveNoTrace, 300),
    },
    gear: {
      eyebrow: text(body.gear?.eyebrow, 80),
      heading: text(body.gear?.heading, 80),
      headingAccent: text(body.gear?.headingAccent, 80),
      caption: text(body.gear?.caption, 120),
      image: base.gear.image,
      weights: pairs(body.gear?.weights, 8, 60, 40, 'label'),
      count: text(body.gear?.count, 120),
      items: pairs(body.gear?.items, 80, 160, 40),
      footnote: text(body.gear?.footnote, 400),
      notes: stringList(body.gear?.notes, 10, 300),
    },
    safety: {
      eyebrow: text(body.safety?.eyebrow, 80),
      heading: text(body.safety?.heading, 80),
      headingAccent: text(body.safety?.headingAccent, 80),
      items: stringList(body.safety?.items, 12, 300),
      skin: {
        title: text(body.safety?.skin?.title, 80),
        body: text(body.safety?.skin?.body, 600),
        tags: stringList(body.safety?.skin?.tags, 6, 60),
        footer: text(body.safety?.skin?.footer, 300),
      },
    },
    epilogue: {
      eyebrow: text(body.epilogue?.eyebrow, 80),
      quote: text(body.epilogue?.quote, 400),
      body: text(body.epilogue?.body, 800),
      footerLeft: text(body.epilogue?.footerLeft, 160),
      footerRight: text(body.epilogue?.footerRight, 160),
      image: base.epilogue.image,
    },
  };

  if (!value.title) return { errors: { title: 'Give the plan a title.' } };
  if (value.itinerary.days.length === 0) {
    return { errors: { 'itinerary.days': 'Keep at least one day in the itinerary.' } };
  }

  return { value };
}
