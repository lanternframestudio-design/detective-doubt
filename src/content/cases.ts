/**
 * The case list. Order follows the usual Hong Kong school-year order of topics.
 * To switch country, change only this line: the row order in the four tables below.
 */
import type { Band, CaseDef, Claim } from '../engine/types';

type Row = [liar: number, title: string, place: string, scene: string, one: string, two: string];
interface BossRow { title: string; place: string; scene: string; one: string; two: string; liar?: number; claims: [string, string, string]; outro?: string[] }

const ROWS: Record<Band, Row[]> = {
  g34: [
    [7, 'The Missing Thirty', 'Tally Bank', 'market', 'The bank counted its coins. Thirty of them vanished!', 'The coin book says 4,037. But what does the 3 mean?'],
    [9, 'The Wrong Change', 'Corner Shop', 'market', 'Mo paid with 52 coins. The bill was 27.', 'The shop gave back 35. That seems a lot!'],
    [22, 'The Dance Pairs', 'School Hall', 'school', 'Two clubs want to dance in pairs.', 'Will somebody be left with no partner?'],
    [1, 'The Shrinking Machine', 'Toy Workshop', 'workshop', 'A machine should make every pile bigger.', 'Today one pile did not grow at all.'],
    [10, 'Sweets for Two', 'Sweet Stall', 'market', 'There are 8 sweets for 2 friends.', 'Someone shared them the wrong way round.'],
    [13, 'The Four-Wheel Fleet', 'Cart Yard', 'station', 'Each cart needs 4 wheels.', 'The yard has an even number of wheels. Is that enough?'],
    [20, 'The Tipping Scale', 'Fruit Dock', 'harbour', 'The dock scale keeps tipping over.', 'Someone wrote the wrong number on the mystery box.'],
    [15, 'The Tiny Rope', 'Boat Shed', 'harbour', 'The boat needs a rope 3 metres long.', 'The rope that came is as short as a shoe.'],
    [19, 'The Late Train', 'Tally Station', 'station', 'The train left at 3:50 and came at 4:10.', 'The guard says it took a full hour!'],
    [5, 'The Smallest Slice', 'Pie Shop', 'bakery', 'Lulu may pick 1/8 or 1/4 of the pie.', 'She wants the big slice. Which one is it?'],
    [6, 'The Unfair Halves', 'Cookie Kitchen', 'bakery', 'One twin got half. The other got a third.', 'But the twin with a third has more!'],
    [11, 'The Leaning Tile', 'Tile Yard', 'workshop', 'The floor needs square tiles.', 'One tile has equal sides but will not fit.'],
    [12, 'No Squares Allowed', 'Frame Shop', 'workshop', 'The sign says: rectangles only.', 'A square frame was thrown out. Was that fair?'],
    [2, 'The Longest Fence', 'Goat Farm', 'park', 'Farmer Bo wants the most grass for the goats.', 'Bo picked the field with the longest fence.'],
    [3, 'The Ribbon Mix-up', 'Gift Shop', 'market', 'Two cards use the same amount of paper.', 'But one ribbon is too short to go around.'],
    [4, 'The Giant Poster', 'Print Room', 'library', 'The poster must be twice as long and wide.', 'The painter bought twice the paint. It ran out!'],
    [16, 'The Cut Carpet', 'Carpet Store', 'market', 'A carpet was cut and the pieces were moved.', 'Did some of the carpet disappear?'],
    [14, 'The Race Times', 'Sports Field', 'park', 'Two jumps: 0.5 metres and 0.35 metres.', 'The judge gave the prize to the wrong jumper.'],
    [17, 'The Tall Bar Election', 'Town Hall', 'school', 'A chart shows team A with a giant bar.', 'Did they really win by that much?'],
    [18, 'The Secret Pattern', 'Clock Tower', 'clocktower', 'The tower door shows 1, 2, 4 and a gap.', 'Someone is sure they know the next number.'],
  ],
  g56: [
    [3, 'The Broken Till', 'Noodle Bar', 'market', 'The till says 2 + 3 × 4 is 20.', 'Customers are paying too much for noodles!'],
    [22, 'The Square Garden', 'Rose Garden', 'park', 'The garden needs 5 squared flowers.', 'The gardener bought only 10.'],
    [15, 'The Two Ferries', 'Fraction Harbour', 'harbour', 'One ferry comes every 4 minutes, one every 6.', 'When do they first come together?'],
    [1, 'The Mixed Paint', 'Paint Shop', 'workshop', 'A third of a tin was mixed with a quarter.', 'The label says 2/7 full. The tin looks fuller.'],
    [18, 'The Longer Lane', 'Swim Club', 'harbour', 'Ana swam 3/8 of a lane. Ben swam 3/5.', 'Who swam further? The coach is very sure.'],
    [2, 'The Ribbon Cutter', 'Ribbon Mill', 'workshop', 'Six metres of ribbon, cut into half metres.', 'Someone ordered only 3 boxes for the pieces.'],
    [23, 'The Shrinking Slice', 'Pie Stall', 'bakery', 'Half of a third of a pie is left.', 'The baker says that is more than half a pie.'],
    [5, 'The Ten-Pack', 'Juice Stand', 'market', 'One bottle holds 2.5 cups.', 'Ten bottles must hold more than 2.50 cups!'],
    [4, 'The Tiny Garden', 'Roof Garden', 'park', 'A bed is 0.3 metres by 0.3 metres.', 'The seed bag says it covers 0.9. Too many seeds!'],
    [27, 'The Late Ferry', 'Ferry Office', 'station', 'The trip takes 1 hour and 30 minutes.', 'The computer was told 1.3 hours. Everyone is late!'],
    [9, 'The Sail Maker', 'Sail Loft', 'harbour', 'A boat needs a triangle sail.', 'The maker used twice as much cloth as needed.'],
    [12, 'The Gap in the Roof', 'Builder’s Yard', 'workshop', 'Three beams should close into a triangle.', 'The rain is getting in through a gap.'],
    [10, 'The Double Tank', 'Fish Market', 'harbour', 'The new fish tank has edges twice as long.', 'They filled it with twice the water. It looks empty!'],
    [24, 'The Lonely Locker', 'Swim Club', 'school', 'Locker codes hide in the factors.', 'Someone swears the biggest number has the most.'],
    [7, 'The Quarter Sale', 'Shoe Store', 'market', 'The sign says 25% off.', 'The clerk took off half. The boss is not happy.'],
    [25, 'The Price Jump', 'Toy Store', 'market', 'Every price goes up by 10%.', 'The clerk added $10 to a $20 toy. Ouch!'],
    [6, 'Double Discount Day', 'Kite Shop', 'market', '20% off, then 20% off again!', 'A shopper wants 40% off. Is that right?'],
    [17, 'The Counter Bag', 'Games Room', 'arcade', 'The bag has red and blue counters, 2 to 3.', 'The label says two thirds are red.'],
    [19, 'The Runny Pancakes', 'Pancake House', 'bakery', 'The recipe is for 4 people. Six came.', 'The batter came out as thick as mud.'],
    [8, 'The Slow Painters', 'Long Fence', 'park', 'Three painters need 6 hours.', 'Three more came to help. Will it take longer?'],
    [11, 'The Fair Share', 'Marble Club', 'school', 'Three friends have 2, 3 and 10 marbles.', 'They want to share them fairly. Is 3 each right?'],
    [26, 'The Missing Score', 'Bowling Hall', 'arcade', 'One player scored 0 in the last game.', 'The team says a 0 does not count.'],
    [13, 'The Cold Case', 'Ice Rink', 'station', 'One room is −5 degrees. One is −2.', 'The ice is melting in the wrong room.'],
    [16, 'The Lucky Coin', 'Coin Arcade', 'arcade', 'Five heads in a row!', 'A player wants to bet everything on tails.'],
    [20, 'The Glasses Count', 'Eye Clinic', 'school', 'Half the class are girls. Half of them wear glasses.', 'The clinic ordered glasses for half the class.'],
  ],
  g78: [
    [1, 'The Minus Mask', 'Mirror Maze', 'arcade', 'A number walked into the maze as −a.', 'Everyone says it must be below zero.'],
    [12, 'The Flipped Sign', 'Lift Tower', 'clocktower', 'Two lifts were in order. Then someone hit "× −1".', 'Now the lower one is on top. Why?'],
    [5, 'The Double Label', 'Stock Room', 'market', 'Two boxes of x were added up.', 'The label says "x squared". The shelf is a mess.'],
    [4, 'The Mashed Order', 'Pizza Place', 'bakery', '3 boxes of x slices and 2 loose slices.', 'The driver wrote "5x" and left.'],
    [3, 'The Short Delivery', 'Loading Dock', 'harbour', 'Two crates, each with x toys and 5 balls.', 'Only 5 balls arrived. Where are the rest?'],
    [6, 'The Unlocked Safe', 'Old Bank', 'library', 'The safe opens when x − 4 = 10.', 'Someone typed 6. The alarm went off.'],
    [11, 'The Wrong Fare', 'Taxi Rank', 'station', 'The fare is $2 a stop plus $3. The bill is $11.', 'The driver says that was 16 stops!'],
    [22, 'The Price Swing', 'Trade Floor', 'market', 'A price rose from 40 to 50, a jump of 25%.', 'Then it fell back. The news said "down 25%".'],
    [7, 'The Vanished Savings', 'Coin Vault', 'library', 'Savings went up 100%, then down 100%.', 'The bank says nothing has changed. The vault is empty.'],
    [24, 'The Growing Debt', 'Loan Office', 'school', 'A loan grows a little every year.', 'The customer owes more than the leaflet said.'],
    [15, 'The Apple Bill', 'Fruit Market', 'market', 'The first bag of fruit had a fair price.', 'The bigger bag has a very strange price.'],
    [16, 'The Paint Recipe', 'Colour Lab', 'lab', 'Red to blue, then blue to green.', 'Someone skipped the blue. The colour is wrong.'],
    [23, 'The Middle Runner', 'Race Track', 'park', 'The prize goes to the median time.', 'They gave it to the runner standing in the middle.'],
    [17, 'The Giant Flag', 'Flag Factory', 'workshop', 'The new flag is 3 times longer each way.', 'They ordered 3 times the cloth. It is not enough.'],
    [18, 'The Double Pizza', 'Pizza Place', 'bakery', 'The new pizza has twice the radius.', 'It costs double. Is that a good deal?'],
    [19, 'The Loop of Light', 'Night Market', 'market', 'Each stall gets the same loop of lights.', 'One stall has almost no room inside.'],
    [30, 'The Railway Crossing', 'Rail Yard', 'station', 'A road crosses two parallel rails.', 'The builder cut all 8 corners at the same angle.'],
    [31, 'The Stretched Photo', 'Photo Booth', 'arcade', 'A photo was made bigger.', 'They added the same to each side. Now the face looks odd.'],
    [20, 'The Impossible Tent', 'Camp Site', 'park', 'Three poles: 3, 4 and 8.', 'The tent will not close. The seller swears it should.'],
    [21, 'The Short Cut', 'City Park', 'park', 'A path cuts across the park.', 'The map says it is as long as going around.'],
    [13, 'The Starting Line', 'Radar Room', 'observatory', 'A ship moves along y = 2x + 1.', 'The guard is watching the wrong starting point.'],
    [14, 'The Steep Street', 'Hill Tram', 'station', 'The tram needs to know the slope.', 'Someone turned the number upside down.'],
    [25, 'The Coin Lock', 'Coin Arcade', 'arcade', 'All the coins must land on heads.', 'The sign says the chance is one half plus one half.'],
    [26, 'The Power of Nothing', 'Power Plant', 'lab', 'The dial goes 8, 4, 2...', 'At power 0 someone wrote 0. The lights went out!'],
    [27, 'The Power Surge', 'Power Plant', 'lab', '2³ and 2⁴ were multiplied.', 'The plant got ready for 2¹². That is far too much.'],
    [8, 'The Two Missing Tiles', 'Tile Museum', 'library', 'A big square floor is a + b wide.', 'Two tiles are missing. Who forgot them?'],
    [9, 'The Lost Middle', 'Tile Museum', 'library', 'A long floor was split into four parts.', 'The bill only lists two of them.'],
    [10, 'The Twin Brackets', 'Print Room', 'library', 'x² − 9 was split into two brackets.', 'Someone used the same bracket twice.'],
    [28, 'The Order of Squares', 'Radar Room', 'observatory', 'Two signals, a and b. The bigger one is a.', 'After squaring, b came out on top.'],
  ],
  g910: [
    [17, 'The Seat Numbers', 'Grand Theatre', 'school', 'Row 1 has 3 seats. Each row adds 4.', 'Every ticket is one row out.'],
    [2, 'The Split Root', 'Old Observatory', 'observatory', 'The telescope needs √(9 + 16).', 'Someone set it to 7. The stars are blurry.'],
    [4, 'The Shared Pipe', 'Water Works', 'lab', 'Two pipes, a and b, feed one tank.', 'Someone flipped each one alone. The tank is overflowing.'],
    [9, 'The Braking Car', 'Test Track', 'station', 'The stopping distance depends on speed squared.', 'At double the speed, the car did not stop in time.'],
    [10, 'The Pizza Party', 'Pizza Place', 'bakery', 'More guests means smaller shares.', 'The host thinks each new guest costs the same.'],
    [8, 'The Ball That Missed', 'Sports Dome', 'park', 'A ball flies along a curve.', 'The coach is sure it must land in two places.'],
    [25, 'The Straight Story', 'News Room', 'library', 'Three graphs all go up.', 'The headline says they all grow the same way.'],
    [6, 'The Doubling Weed', 'Lily Pond', 'park', 'A weed doubles every day.', 'The gardener thinks 10 days makes it 20 times bigger.'],
    [18, 'The Free Car', 'Car Lot', 'station', 'A car loses 20% of its value each year.', 'A buyer is waiting 5 years to get it for free.'],
    [5, 'The Log Book', 'Sound Studio', 'arcade', 'Loudness is measured with logs.', 'Someone added two logs and got a strange sound.'],
    [11, 'The Bent Ladder', 'Fire Station', 'station', 'A ladder, a wall and a sloping floor.', 'The builder used a² + b² = c². The ladder fell short.'],
    [13, 'The Spotlight', 'Round Stage', 'school', 'One light is in the centre, one at the edge.', 'Both were set to the same angle. The stage is half dark.'],
    [14, 'The Half Circle Stage', 'Round Stage', 'school', 'Seats are placed along a half circle.', 'Someone says each seat sees a different angle.'],
    [12, 'The Double Ramp', 'Skate Park', 'park', 'The ramp angle was doubled.', 'They expected double the height. The skater landed short.'],
    [3, 'The Crane Angle', 'Harbour Crane', 'harbour', 'The crane turned by A, then by B.', 'The hook is not at the height they planned.'],
    [24, 'The Wet Bus Pass', 'Bus Depot', 'station', 'Rain one day, a lost pass another.', 'Someone says both on one day is very likely.'],
    [15, 'The Three-Roll Prize', 'Dice Hall', 'arcade', 'Win if you roll a 6 in three tries.', 'The sign says you win half of the time.'],
    [23, 'The Average Pay', 'Job Office', 'library', 'The poster shows a great average pay.', 'Not one worker earns that much.'],
    [16, 'The Ice Cream Ban', 'Sunny Beach', 'harbour', 'More ice cream, more sunburn!', 'The mayor wants to ban ice cream.'],
    [21, 'The Forgotten First', 'Server Room', 'lab', 'A robot adds up the prizes.', 'The very first prize is never counted.'],
    [22, 'One Too Far', 'Server Room', 'lab', 'A robot reads each name on a list.', 'At the end it always calls out "nobody".'],
    [19, 'The Coin Counter', 'Server Room', 'lab', 'A robot checks if 0.1 + 0.2 is 0.3.', 'It keeps saying no. Is it broken?'],
    [7, 'The False Zeros', 'Launch Pad', 'observatory', 'The rocket lands where the equation is true.', 'Two landing spots were marked. Both look wrong.'],
  ],
};

const BOSSES: Record<Band, [BossRow, BossRow, BossRow, BossRow]> = {
  g34: [
    { title: 'Boss: The Fog Rolls In', place: 'Main Square', scene: 'park', one: 'Thick fog fills the square. Dr. Sure is near.', two: 'Three people speak. Maybe nobody is lying this time.', claims: ['g34-01a', 'g34-13b', 'g34-22b'] },
    { title: 'Boss: The Round Trip', place: 'Ferry Pier', scene: 'harbour', one: 'The ferry only stops at hundreds.', two: 'It keeps stopping at the wrong pier. Look very closely.', liar: 8, claims: ['g34-08', 'g34-08a', 'g34-08b'] },
    { title: 'Boss: Three Straight Faces', place: 'Shape Museum', scene: 'library', one: 'Dr. Sure says one guard is lying.', two: 'Test them well. Dr. Sure is not always right.', claims: ['g34-11a', 'g34-12a', 'g34-12b'] },
    { title: 'Final Boss: The Box Around Everything', place: 'Dr. Sure’s Lab', scene: 'lab', one: 'You found the fog machine! It runs on one big rule.', two: 'Break the rule and the fog will clear.', liar: 21, claims: ['g34-21', 'g34-21a', 'g34-02b'], outro: ['The fog clears. Dr. Sure sits down and holds up one old drawing.', '“I tested my rule on one shape. A square. It worked, so I never tried another.”', 'One lucky example fooled Dr. Sure. It will not fool you.'] },
  ],
  g56: [
    { title: 'Boss: Fog on the Water', place: 'Fraction Harbour', scene: 'harbour', one: 'The harbour is full of fog. Ships are stuck.', two: 'Three sailors speak. Are any of them wrong?', claims: ['g56-04b', 'g56-02a', 'g56-05a'] },
    { title: 'Boss: The Prime Suspect', place: 'Number Jail', scene: 'station', one: 'Two primes broke out of jail.', two: 'Their sum is the clue. Watch the smallest one.', liar: 14, claims: ['g56-14', 'g56-14a', 'g56-14b'] },
    { title: 'Boss: The Honest Kitchen', place: 'Grand Kitchen', scene: 'bakery', one: 'Dr. Sure says a cook is lying.', two: 'Prove each one right, or find the lie.', claims: ['g56-19a', 'g56-08a', 'g56-17a'] },
    { title: 'Final Boss: The Folding Room', place: 'Dr. Sure’s Lab', scene: 'lab', one: 'The fog machine folds paper all night long.', two: 'It uses one rule about fold lines. Break it!', liar: 21, claims: ['g56-21', 'g56-21a', 'g56-21b'], outro: ['The machine stops. A paper square falls out.', '“I folded one square,” says Dr. Sure. “Four lines. I was so sure that I stopped looking.”', 'One lucky example is not proof. You knew that.'] },
  ],
  g78: [
    { title: 'Boss: Fog in the Tower', place: 'Signal Tower', scene: 'clocktower', one: 'The signal tower is lost in fog.', two: 'Three signals. Dr. Sure says one is false. Is it?', claims: ['g78-01a', 'g78-02a', 'g78-12a'] },
    { title: 'Boss: The Small Square', place: 'Mirror Maze', scene: 'arcade', one: 'A mirror squares every number that walks in.', two: 'Most come out bigger. Some do not.', liar: 2, claims: ['g78-02', 'g78-02b', 'g78-28b'] },
    { title: 'Boss: The Honest Tiles', place: 'Tile Museum', scene: 'library', one: 'Three experts, three long rules.', two: 'They look wrong. But are they?', claims: ['g78-08a', 'g78-09a', 'g78-10b'] },
    { title: 'Final Boss: The Missing Answer', place: 'Dr. Sure’s Lab', scene: 'lab', one: 'The fog machine wants one number: x² = 9.', two: 'Dr. Sure typed 3 and walked away. What was missed?', liar: 29, claims: ['g78-29', 'g78-29a', 'g78-29b'], outro: ['You type −3. The machine shakes, coughs and stops.', '“I found one answer,” whispers Dr. Sure. “It worked. So I never looked on the other side of zero.”', 'One lucky example. That was all it took.'] },
  ],
  g910: [
    { title: 'Boss: Fog Over the City', place: 'City Hall', scene: 'clocktower', one: 'Dr. Sure has taken over the news.', two: 'Three experts are on air. Test every one of them.', claims: ['g910-02a', 'g910-05a', 'g910-04b'] },
    { title: 'Boss: The Average Speed', place: 'Highway Control', scene: 'station', one: 'Out at 60, back in heavy traffic.', two: 'The speed report does not match the clock.', liar: 1, claims: ['g910-01', 'g910-01a', 'g910-01b'] },
    { title: 'Boss: The Honest Odds', place: 'Dice Hall', scene: 'arcade', one: 'Dr. Sure says the games are fixed.', two: 'Prove that all three odds are fair, or find the cheat.', claims: ['g910-15a', 'g910-15b', 'g910-24b'] },
    { title: 'Final Boss: The Search for Truth', place: 'Dr. Sure’s Lab', scene: 'lab', one: 'The fog machine can search any list, says Dr. Sure.', two: 'It has been hiding the truth in a messy one.', liar: 20, claims: ['g910-20', 'g910-20a', 'g910-20b'], outro: ['You feed the machine a mixed-up list. It searches, fails and shuts down.', '“I tested it once,” says Dr. Sure. “That list just happened to be sorted. I trusted one lucky example.”', '“Teach me to doubt,” says Dr. Sure. Hoot is already making tea.'] },
  ],
};

const two = (n: number) => String(n).padStart(2, '0');
export function buildCases(band: Band, claims: Claim[]): CaseDef[] {
  const byId = new Map(claims.map((c) => [c.id, c]));
  const rows = ROWS[band];
  const bosses = BOSSES[band];
  const gap = Math.ceil(rows.length / 4);
  const out: CaseDef[] = [];
  const addBoss = (b: BossRow, last: boolean) => {
    const n = out.length + 1;
    const par = b.liar ? 6 : 8;
    out.push({ id: `${band}-c${two(n)}`, band, n, boss: true, ...(b.liar ? {} : { noLiar: true }), ...(last ? { final: true } : {}), title: b.title, place: b.place, scene: b.scene, story: [b.one, b.two], claims: b.claims, budget: par + 3, par, ...(b.outro ? { outro: b.outro } : {}) });
  };
  rows.forEach(([liar, title, place, scene, one, twoText], i) => {
    const id = `${band}-${two(liar)}`;
    const c = byId.get(id);
    if (!c || c.kind !== 'liar') throw new Error(`Case "${title}" needs liar ${id}`);
    const par = c.hidden ? 6 : c.tier >= 4 ? 5 : 4;
    out.push({ id: `${band}-c${two(out.length + 1)}`, band, n: out.length + 1, title, place, scene, story: [one, twoText], claims: [id, id + 'a', id + 'b'], budget: par + 4, par });
    if ((i + 1) % gap === 0 && i + 1 < rows.length) addBoss(bosses[(i + 1) / gap - 1]!, false);
  });
  while (out.filter((c) => c.boss).length < 4) { const k = out.filter((c) => c.boss).length; addBoss(bosses[k]!, k === 3); }
  return out;
}
