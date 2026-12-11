// Realistic stories (and missing subtitles) for the sample trips, keyed by slug.
// Each story is an array of paragraphs; they are joined with a blank line, which
// is how the trip page splits main_text into <p> elements.
// Used by scripts/db-seed-test.mjs (new databases) and scripts/db-seed-stories.mjs
// (existing databases).

const story = (subtitle, ...paragraphs) => ({ subtitle, text: paragraphs.join("\n\n") });

export const STORIES = {
  "iceland-ring-road-2019": story(
    "Waterfalls and midnight sun",
    `We picked up a small camper van in Reykjavik and set off clockwise on Route 1, the 1,300 km ring road that circles the island. In mid-June the sun barely dips below the horizon, so we often drove, hiked and cooked dinner long after what felt like bedtime.`,
    `The south coast delivered the postcard stops first: Seljalandsfoss, where you can walk behind the curtain of water, and Skógafoss, then the icebergs drifting across the Jökulsárlón glacier lagoon. In the north we soaked in the geothermal pools around Mývatn, stood in the spray at Dettifoss and watched puffins from a cliff edge.`,
    `Campsites were cheap and simple, the wind was a constant companion and the weather changed every hour. We learned to keep rain gear within arm's reach and to fill the tank whenever we saw a petrol station.`,
  ),
  "rome-long-weekend-2019": story(
    "Four days, three plates of carbonara",
    `We landed on Thursday evening and spent the first night walking from the Pantheon to the Trevi Fountain, which is far less crowded after dark. Friday morning belonged to the Vatican: we booked the earliest slot for the museums and reached the Sistine Chapel before the tour groups filled it.`,
    `Saturday was the food tour we had been looking forward to. Our guide took us through Testaccio and Trastevere for supplì, cacio e pepe, artichokes and a very serious debate about whether cream belongs in carbonara (it does not). We also gave the Colosseum and the Forum a slow, sunny afternoon.`,
    `On Sunday we kept it light with coffee standing at the bar, one last gelato and a stroll through the Villa Borghese gardens before the airport.`,
  ),
  "vietnam-north-to-south-2019": story(
    "Three weeks on the Reunification Express",
    `We started in Hanoi, wandering the Old Quarter on foot and eating pho for breakfast on a plastic stool. Then we boarded the train south, and for three weeks the railway line set the rhythm of the trip: short hops, sleeper berths and a lot of time watching rice fields slide past the window.`,
    `Hue gave us the imperial citadel and its tombs, and the stretch over the Hai Van Pass towards Da Nang was the most scenic ride of the journey. In Hoi An we had clothes tailored in a day and watched the lantern-lit river at night. Nha Trang was a beach break before the final leg.`,
    `We finished in Ho Chi Minh City with a half-day at the Cu Chi tunnels, banh mi from a street cart and a rooftop beer above the motorbike chaos. The trains were slow, but that was the point.`,
  ),
  "vienna-christmas-markets-2019": story(
    "Mulled wine and imperial coffee houses",
    `We chose mid-December for Vienna because every square seems to turn into a Christmas market. The big one in front of the City Hall had a skating path winding through the trees, while the smaller markets at Spittelberg and Karlsplatz felt more local, with hand-made ornaments and Punsch in souvenir mugs.`,
    `Between markets we warmed up in traditional coffee houses with a slice of Sachertorte and a Melange, and spent a snowy afternoon at Schönbrunn Palace. Four days were just enough to eat too much and still catch an evening concert.`,
  ),
  "morocco-desert-2020": story(
    "Camels and starry skies",
    `We began in Marrakesh, getting pleasantly lost in the medina and eating dinner at the stalls of Jemaa el-Fnaa as the square filled with storytellers and musicians. Then we hired a driver and crossed the High Atlas over the Tizi n'Tichka pass, with a stop at the clay fortress of Aït Benhaddou.`,
    `The highlight came at the end of the road: the Erg Chebbi dunes near Merzouga. We rode camels at sunset to a tented camp, ate tagine by candlelight and lay on warm sand under more stars than we had ever seen. The desert nights in February were bitterly cold, so the blankets were welcome.`,
    `It turned out to be the last big trip before the world slowed down that spring, which makes the memory even sweeter.`,
  ),
  "lake-balaton-2020": story(
    "A summer week at the Hungarian sea",
    `With long-distance travel complicated that summer, we spent a week at Lake Balaton, Central Europe's largest lake. We rented a small house a short walk from the shore, and days settled into a lazy routine: swimming in the warm, shallow water, paddle-boarding in the morning calm and long lunches of lángos.`,
    `We took the ferry across to Tihany to see the abbey and the lavender fields in bloom, drove along the quieter northern shore for wine tasting in Badacsony and cooled off with ice cream every evening. It felt like a proper holiday without leaving the country.`,
  ),
  "croatia-sailing-2020": story(
    "A week on the Adriatic",
    `We chartered a sailboat in Split and spent seven days hopping between islands. The routine was simple: sail in the afternoon when the maestral wind picked up, find a quiet bay for the night and swim off the stern before breakfast.`,
    `Our route took us from Šolta to Hvar, with its lavender-scented old town, then out to the remote island of Vis, where we ate fresh fish in a family-run konoba. On the way back we anchored near Bol on Brač to see the shifting tip of Zlatni Rat beach. A short squall one evening reminded us to respect the sea, but most nights were calm and warm.`,
  ),
  "tatra-hiking-2021": story(
    "Mountain huts and ridge walks",
    `We based ourselves on the Slovak side of the High Tatras and spent the week moving between mountain huts. In late June the higher trails had only just reopened after the winter closure, so patches of snow still lay in the gullies and we were glad to have brought microspikes.`,
    `Highlights were the glacial lakes around Popradské pleso, a long ridge walk with views of jagged granite in every direction and the border climb of Rysy, which stands on the line between Slovakia and Poland. We descended to the Polish side to see the famous Morskie Oko lake and ended the week in Zakopane with a plate of grilled oscypek cheese.`,
    `The huts serve hot soup, tea with rum and surprisingly good dumplings, which makes carrying a light pack a pleasure.`,
  ),
  "greek-islands-2021": story(
    "Two weeks of ferries and feta",
    `We made a loose plan to visit three Cyclades islands and let the ferry timetable decide the rest. Naxos came first, with its enormous marble gate on the waterfront, long sandy beaches and mountain villages where we ate grilled meat and local cheese at tables under plane trees.`,
    `On Paros we based ourselves in Naoussa, a whitewashed fishing harbour that fills with restaurants at night, and rented scooters to reach quiet beaches on the other side of the island. We ended on Santorini, where the view over the flooded caldera from Fira and Oia really is as dramatic as the photos.`,
    `The strong summer meltemi wind delayed one ferry by half a day, but nobody in the harbour seemed worried, and neither were we after the second Greek salad of the day.`,
  ),
  "paris-weekend-2021": story(
    "Two days of museums and croissants",
    `We took an early train on Friday and had a buttery croissant on a bench by the Seine before our first museum. The Musée d'Orsay was the right choice for a short stay: impressionist favourites under the old station clock, and far less overwhelming than the Louvre.`,
    `On Saturday we climbed the hill to Montmartre, wandered through the artists' square and ate crêpes in the afternoon sun. Showing a health pass at every entrance was still part of life that autumn, but it did not spoil the mood. Sunday was for a slow bakery breakfast and a last walk along the river.`,
  ),
  "canary-winter-sun-2022": story(
    "Escaping January on a volcano island",
    `After a grey start to the year we flew to Tenerife for a week of sunshine, and it worked. Daytime temperatures hovered around 22 degrees, the Atlantic was cool but swimmable and we spent the first days on the black sand beach of Las Teresitas.`,
    `The main goal was Mount Teide, Spain's highest peak. We booked the free summit permit weeks in advance, took an early start and walked up through a lunar landscape of lava fields, with sulphur steam rising near the top. The views over the clouds below us were worth every step.`,
    `We rounded off the week with the cliffside village of Masca and plenty of papas arrugadas with spicy mojo sauce.`,
  ),
  "scotland-highlands-2022": story(
    "Rain, lochs and single malts",
    `We drove north from Glasgow past Loch Lomond and through Glencoe, where the road runs between steep mountains that seem to change colour with every cloud. Fort William was our base for a couple of nights before the long drive west to the Isle of Skye.`,
    `On Skye we hiked to the Fairy Pools, climbed the Old Man of Storr in a fine drizzle and visited the Talisker distillery for a dram that tasted of smoke and sea salt. The single-track roads with passing places took some getting used to, but the locals were patient.`,
    `On the way back we stopped at Eilean Donan Castle and at the Oban distillery. May turned out to be a good month: long evenings, no midges yet and a few days of surprising sunshine.`,
  ),
  "balkan-backpacking-2022": story(
    "Six countries in three weeks",
    `We travelled by bus with one backpack each, starting in Ljubljana and moving south through Slovenia and Croatia, where the turquoise rivers and waterfalls of Plitvice were our first big stop. The summer heat was intense, so we planned most walking for early mornings.`,
    `Bosnia and Herzegovina was the emotional heart of the trip: the rebuilt Old Bridge in Mostar and the winding streets of Sarajevo, where history is visible in the architecture. Then Montenegro and the Bay of Kotor, followed by Albania, where Berat's hillside houses earned their nickname of the city of a thousand windows.`,
    `We ended on the shore of Lake Ohrid in North Macedonia, swimming in clear water. Border crossings by bus could take hours, but every ride came with a view and a story from another passenger.`,
  ),
  "new-york-2022": story(
    "A week in the city that never sleeps",
    `We spent a full week in New York and still ran out of time. Days began with a bagel and coffee, then we walked: across the Brooklyn Bridge, through Central Park, where the first autumn colours were starting, and along the High Line above the streets of Chelsea.`,
    `We split our museum time between the Met and the Museum of Modern Art and saw a Broadway show one evening, which was as good as everyone says. Pizza by the slice, a ride on the Staten Island ferry for the skyline and a late night in a jazz club in the Village rounded out the week.`,
  ),
  "thailand-islands-2022": story(
    "Christmas on the beach",
    `We landed in Bangkok in December and gave ourselves three days for the Grand Palace, Wat Arun at sunset and street food in Chinatown, where every stall seemed better than the last. Then we flew north to Chiang Mai, a gentler city of temples and night markets.`,
    `From Chiang Mai we visited an ethical elephant sanctuary and the hilltop temple of Doi Suthep before heading south to the Andaman coast. We spent Christmas and New Year on Koh Lanta, a laid-back island with long beaches, where we watched fireworks and floating lanterns from the sand.`,
    `Moving by bus, plane and boat over three weeks tested our packing skills, but ending the year barefoot on a beach felt like winning at winter.`,
  ),
  "berlin-work-trip-2023": story(
    "Conference days, one free afternoon",
    `Most of this trip was a tech conference: long sessions, coffee in paper cups and evenings spent catching up with colleagues over currywurst. The venue was easy to reach by train, which made the daily commute painless.`,
    `We stayed one extra day, and used it well. We walked past the Brandenburg Gate, saw the murals at the East Side Gallery and spent the afternoon on Museum Island before a late döner. A short trip, but full.`,
  ),
  "japan-golden-route-2023": story(
    "Two weeks of trains and temples",
    `We followed the classic route and let the bullet train do the heavy lifting. Tokyo came first, with its endless neon districts, sushi counters and quiet shrines tucked between office blocks. The cherry blossoms there were already dropping petals, as the season had started early that year.`,
    `From Tokyo we went to Hakone for a night in a traditional ryokan with an outdoor onsen and a view of Mount Fuji on a clear morning. In Kyoto the blossoms were just past their peak, but petals still carpeted the Philosopher's Path, and we explored temples and tea houses for several days.`,
    `Osaka was all about street food in Dotonbori: takoyaki, okonomiyaki and late-night noodles. We finished in Hiroshima, visiting the Peace Memorial Park and the floating torii gate on nearby Miyajima. Quiet, precise and kind: Japan left a lasting impression.`,
  ),
  "norway-fjords-2023": story(
    "Fjords, trains and the Troll's Tongue",
    `We started in Bergen, walking the colourful wooden wharf of Bryggen and eating fish soup in the rain, which the city is famous for. Then came the classic scenic route: a train to Myrdal and the steep Flåm Railway down to the village on the Aurlandsfjord, followed by a boat trip through the narrow Nærøyfjord.`,
    `The big challenge was Trolltunga. The hike is about 27 km return and took us ten hours, climbing steeply from the car park to a rock ledge that sticks out over a 700 m drop. Standing in line for the photo was part of the experience. At midsummer the light lasted well into the night, so there was no rush to be down before dark.`,
  ),
  "usa-west-coast-2023": story(
    "Highway 1, Yosemite and the desert",
    `We flew into San Francisco, spent a few foggy days in the city and then began the loop in a rental car. First stop was Yosemite, where we hiked to Glacier Point, watched the sun go down on Half Dome and learned that campsite reservations disappear within minutes.`,
    `Next came the giant sequoias, then the long drive back to the coast for the legendary stretch of Highway 1 through Big Sur, crossing Bixby Bridge and stopping at every viewpoint. Los Angeles meant tacos, the Santa Monica pier and a lot of traffic.`,
    `We saw the desert at dawn and dusk in Joshua Tree, because midday temperatures were too hot to be outside, and finished in San Diego with surf lessons and fish tacos. Three weeks, thousands of kilometres and an ever-growing playlist.`,
  ),
  "prague-weekend-2023": story(
    "Beer halls and a clock that draws a crowd",
    `We arrived on Friday evening and went straight to a beer hall for svíčková with bread dumplings and a pint of fresh Czech lager. On Saturday we crossed Charles Bridge at dawn, when only photographers and joggers were out, and climbed to Prague Castle for the views over the red roofs.`,
    `The astronomical clock on Old Town Square drew its usual crowd on the hour, and we skipped the tourist pastries in favour of hot wine from a street stall. On Sunday we walked through Vyšehrad and caught the tram back for the airport. The perfect city for a short November break.`,
  ),
  "peru-bolivia-2024": story(
    "Three weeks above 3,000 metres",
    `We flew straight into Cusco at 3,400 m and gave ourselves several days to adjust, sipping coca tea and keeping our walks gentle. Then we explored the Sacred Valley and took the train to Aguas Calientes, where a very early bus took us up to Machu Picchu. The Inca Trail is closed in February, but arriving as the clouds lifted off the ruins was unforgettable.`,
    `We continued to Lake Titicaca, visiting the reed islands of the Uros and the quiet island of Taquile, and crossed the border into Bolivia at Copacabana. After Isla del Sol and a night in La Paz, we travelled on to Uyuni.`,
    `February is the rainy season, and that turned out to be a gift: a thin layer of water covered the salt flat and turned it into a perfect mirror of the sky. A tough trip for lungs and legs, and absolutely worth it.`,
  ),
  "amsterdam-tulips-2024": story(
    "Tulip season and canal-side cafés",
    `We timed this long weekend for tulip season. On Saturday we took a bus to Keukenhof and spent hours among millions of blooming bulbs, with rows of colour arranged like paintings. Outside the park, the surrounding fields were just as spectacular from a rented bike.`,
    `Back in the city we took a canal cruise at golden hour, ate stroopwafels warm from a market stall and found a cosy brown café with a plate of bitterballen. Cycling in Amsterdam takes some nerve, but we got used to it by Sunday.`,
  ),
  "alps-cycling-2024": story(
    "Climbing the Stelvio and Grossglockner",
    `Ten days on road bikes with panniers took us over some of the best-known passes in the Alps. We started in Austria at Zell am See and tackled the Grossglockner High Alpine Road, a long, steady climb to over 2,500 m with glaciers in view and marmots whistling beside the road.`,
    `From there we crossed into Italy and worked our way west through South Tyrol, where the Alpine villages turned into vineyards and apple orchards. The highlight was the Stelvio Pass: 48 hairpin bends on the northern side, a sea of cyclists and the biggest sense of achievement of the trip when we reached the summit at 2,757 m.`,
    `Afternoon thunderstorms were the main danger, so we started early every morning and learned to love second breakfast in mountain huts.`,
  ),
  "sicily-family-2024": story(
    "Palermo, Etna and long beach days",
    `We spent two weeks in Sicily with family, renting a car in Palermo. The city was loud, chaotic and delicious: we ate arancine, panelle sandwiches and cannoli, and admired the golden mosaics in the Cappella Palatina.`,
    `We spent most days on the coast, at Mondello, Cefalù and San Vito lo Capo, where the sea was clear and the sand fine. A summer heatwave pushed temperatures above 40 degrees, so we ate breakfast of granita with brioche by the sea and stayed in the shade in the afternoons.`,
    `The highlight for everyone was Mount Etna. We took the cable car and a guided walk across the lava fields near the summit craters, with steam rising from cracks in the ground.`,
  ),
  "istanbul-2024": story(
    "Where Europe meets Asia",
    `Our five days in Istanbul started with the big sights: the Blue Mosque, the vast dome of Hagia Sophia and the labyrinth of the Grand Bazaar, where a polite no and a glass of tea are both part of the bargaining. The Spice Bazaar was easier to enjoy, with piles of Turkish delight and saffron.`,
    `The best afternoon was on the water. We took a ferry along the Bosphorus and crossed to Kadıköy on the Asian side, where we ate fish sandwiches by the pier and strolled through the market streets. We ended the trip in a traditional hammam, then ate baklava on the way back to the hotel.`,
  ),
  "lapland-northern-lights-2025": story(
    "Minus 25 degrees and green skies",
    `We flew to Finnish Lapland in late January for the cold, the dark and the chance of seeing the northern lights. Our cabin had a wood-fired sauna, and the routine each day was to warm up, step outside, roll in the snow and try not to think about the temperature, which dropped to minus 25.`,
    `We drove our own team of huskies across frozen forest, an experience that was louder, faster and more fun than we expected. Back at the cabin, we stood under a clear sky waiting for the aurora, and on the third night green ribbons rippled overhead for nearly an hour.`,
    `Wool layers, hand warmers and spare batteries for the camera were the secret to staying comfortable. Our eyelashes froze, but the memories will last.`,
  ),
  "south-africa-safari-2025": story(
    "Big five and the Cape of Good Hope",
    `We started the trip in Kruger National Park, where early game drives turned up elephants at a waterhole, a pride of lions resting in the grass and a rhino crossing the road. We spotted four of the big five in the first few days; the leopard stayed hidden until our final evening.`,
    `After a flight to the coast we picked up a rental car and drove the Garden Route west, with stops at the forests of Tsitsikamma, the lagoons of Knysna and a walk on a deserted beach near Plettenberg Bay. In Cape Town we rode the cable car up Table Mountain, visited the penguins at Boulders Beach and drove down to Cape Point.`,
    `Late March is the end of summer there, which meant warm days, few crowds and a wine tasting in Stellenbosch as the perfect final stop.`,
  ),
  "city-break-kyoto": story(
    "Temples under the cherry blossoms",
    `We loved Kyoto on our earlier Japan trip but had missed the blossoms at their peak, so this time we returned in early April to catch the real thing. We did not plan much: we walked along the Philosopher's Path under tunnels of pale pink petals and picnicked in Maruyama Park with snacks from the Nishiki Market.`,
    `We got up early for Fushimi Inari and the bamboo grove in Arashiyama, before the crowds, and spent one evening in Gion hoping for a glimpse of a geiko. A tea ceremony in a quiet garden was the calmest hour of the trip. The blossoms were at full bloom for our entire stay.`,
  ),
  "mexico-yucatan-2025": story(
    "Cenotes, ruins and cochinita pibil",
    `We rented a car in Cancún and drove the Yucatán peninsula over two weeks. In Valladolid we swam in the cool cenote of Zací, and later floated through the bright, clear caves of Dos Ojos near Tulum. The water is startlingly clear, and the contrast with the humid heat above ground is wonderful.`,
    `The ruins were the cultural core: we reached Chichén Itzá at opening time to beat the crowds, then climbed the pyramid at Ek Balam and walked the dramatic cliffside site of Tulum above the Caribbean. We also spent a few days in Mérida, eating cochinita pibil and listening to music in the plaza.`,
    `May is hot and humid, with rain starting to build, and the beaches had heavy seaweed that year, but early starts and swims in cenotes solved most problems.`,
  ),
  "baltic-road-trip-2025": story(
    "Three capitals in ten days",
    `We began in Vilnius, with its baroque Old Town and the self-declared Republic of Užupis, then drove north via the Hill of Crosses, a field of thousands of crosses that is moving in its stubbornness. In Latvia, Riga offered Art Nouveau streets and a food market inside old Zeppelin hangars.`,
    `We took a day trip to Sigulda for castles and forest walks before continuing to Estonia, with a swim stop on the beach in Pärnu. Tallinn rewarded us with a medieval Old Town, towers and cobbled lanes. In mid-July the sun set after ten at night, so there was always time for one more walk.`,
    `Dropping off a rental car in another country carried a one-way fee, but the roads were easy and the distances between capitals were short.`,
  ),
  "london-weekend-2025": story(
    "A West End show and a Thames walk",
    `We took an early train on Friday and kept the weekend simple. After a coffee in Soho, we walked along the Thames from the Tate Modern to Borough Market, where lunch was a roast pork roll followed by too many samples.`,
    `The reason for the trip was a West End musical on Saturday night, and it delivered. On Sunday we had a proper roast dinner in a traditional pub and caught a bus back across the river with a last look at Big Ben. Short, busy, perfect.`,
  ),
  "australia-nz-2025": story(
    "Five weeks down under",
    `We started in Sydney with the classics: the Opera House from the ferry and the coastal walk from Bondi to Coogee. Then we flew north to Cairns and boarded a boat to the Great Barrier Reef, where we snorkelled over coral gardens. Stinger season had just started, so we wore full-body suits in the water.`,
    `From Auckland we rented a camper van and explored New Zealand for three weeks. On the North Island we walked among the geothermal pools of Rotorua before taking the ferry from Wellington to Picton. The South Island was the highlight: the Abel Tasman coast, the glaciers of Franz Josef and a misty cruise on Milford Sound.`,
    `We ended in Queenstown with an easy walk and a last long dinner. Spring weather brought wildflowers and plenty of rain, but the long drives were worth every kilometre.`,
  ),
  "madeira-hiking-2026": story(
    "Levada walks above the Atlantic",
    `Madeira is crisscrossed by levadas, narrow irrigation channels with a path alongside, and we spent the week walking them. One day was the Caldeirão Verde route, through tunnels where we were glad to have brought head torches, ending at a waterfall in a green amphitheatre.`,
    `Another day we took the short Levada das 25 Fontes walk past dozens of small cascades. In March the weather changes quickly, so we often found sunshine in Funchal and mist at the top of the mountains. Evenings were for espetada, bolo do caco with garlic butter and a poncha in the old town.`,
  ),
  "georgia-caucasus-2026": story(
    "Supra feasts and mountain villages",
    `We landed in Tbilisi and spent a few days wandering through the old town with its carved wooden balconies, visiting the sulphur bathhouses and tasting khachapuri and khinkali at every opportunity. We learned quickly that a Georgian feast, a supra, is led by a toastmaster and lasts for hours.`,
    `Then we took the Georgian Military Road north to Kazbegi. We hiked up to the Gergeti Trinity Church, which sits at 2,170 m against the snowy peak of Mount Kazbek, in meadows full of June wildflowers. The road back passed ski-resort villages and old watchtowers.`,
    `We spent our last days in Kakheti, the wine region, tasting amber wine made in clay qvevri jars and staying with a family that served us far more food than we could finish.`,
  ),
  "copenhagen-2027": story(
    "Planning a design-museum weekend",
    `This trip is still a plan. The idea is a long February weekend built around design: the Designmuseum Danmark for classic Danish chairs, and a day trip by train to the Louisiana Museum of Modern Art, which sits on the coast north of the city.`,
    `We want to leave room for bakeries, a walk along Nyhavn in the cold and an evening somewhere cosy. Flights and a small hotel near the centre are the next things to book.`,
  ),
  "patagonia-someday": story(
    "A dream trip to the end of the world",
    `Patagonia is the trip we keep on the list. The plan: hike the W trek in Torres del Paine in Chile, cross to Argentina to see the Perito Moreno glacier and spend a few days around Fitz Roy in El Chaltén.`,
    `The best time is the southern summer, from November to March, and mountain refuges need to be booked months ahead, so we cannot start planning too early. We will need at least three weeks, good boots and a lot of patience for the wind.`,
  ),
};
