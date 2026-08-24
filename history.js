/* =========================================================================
   TURNING POINT — historical content
   Post-mission context, collectable intel entries and the short quiz.

   Everything here is drawn from the established historical record. Where
   figures are disputed the text says so. Where the game simplifies events
   for playability, the "gameplay note" says that too — the player should
   never be left unable to tell the difference.
   ========================================================================= */
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});

  /* ===================================================================== */
  /*  COLLECTABLE INTEL                                                    */
  /* ===================================================================== */
  TP.INTEL = {
    /* ---- USA ---- */
    overlord: { type: 'document', icon: '📜', title: 'OPERATION OVERLORD',
      text: 'The Normandy landings were preceded by months of deception. Operation Bodyguard, ' +
            'and its Fortitude sub-plans, worked to convince German commanders that the main ' +
            'invasion would come at the Pas-de-Calais. Reserves were held back from Normandy ' +
            'for weeks as a result.' },
    atlanticwall: { type: 'map', icon: '🗺️', title: 'THE ATLANTIC WALL',
      text: 'German coastal defences ran from Norway to the Spanish border. At Omaha the ' +
            'defenders held fortified strongpoints on bluffs overlooking the sand, sited to ' +
            'fire along the beach rather than out to sea.' },
    higgins: { type: 'equipment', icon: '🎖️', title: 'THE LANDING CRAFT',
      text: 'The shallow-draught LCVP, widely known as the Higgins boat, let troops be landed ' +
            'directly onto open beaches. Eisenhower later credited its designer, Andrew Higgins, ' +
            'as a decisive figure in winning the war.' },

    cobra: { type: 'document', icon: '📜', title: 'OPERATION COBRA',
      text: 'Cobra opened on 25 July 1944 with a massive bombardment west of Saint-Lô. Some ' +
            'bombs fell short onto American positions, killing over a hundred US soldiers ' +
            'including Lieutenant General Lesley McNair.' },
    hedgerow: { type: 'map', icon: '🗺️', title: 'THE BOCAGE',
      text: 'Norman fields were bounded by earth banks topped with dense hedge, some centuries ' +
            'old. Each field became a walled compartment that had to be taken separately. ' +
            'Progress was often measured in hundreds of yards a day.' },
    rhino: { type: 'equipment', icon: '🎖️', title: 'THE HEDGEROW CUTTER',
      text: 'Tanks that climbed a hedgerow exposed their thin belly armour. Sergeant Curtis ' +
            'Culin is credited with the prong-shaped cutter, welded from beach obstacle steel, ' +
            'that let a Sherman punch straight through the bank instead.' },

    remagen: { type: 'document', icon: '📜', title: 'THE LUDENDORFF BRIDGE',
      text: 'On 7 March 1945 troops of the US 9th Armored Division found the Remagen bridge ' +
            'still standing. German demolition charges fired but failed to drop the span. The ' +
            'bridge finally collapsed on 17 March, by which time pontoon bridges carried the crossing.' },
    volkssturm: { type: 'photograph', icon: '📷', title: 'THE LAST LEVY',
      text: 'The Volkssturm, raised in October 1944, conscripted men from 16 to 60 who had not ' +
            'already been called up. Training and equipment were minimal, and units were often ' +
            'committed straight into front-line fighting.' },
    rhinecrossing: { type: 'map', icon: '🗺️', title: 'CROSSING THE RHINE',
      text: 'The Rhine was the last major natural barrier into Germany. Remagen gave the Allies ' +
            'an unplanned bridgehead weeks ahead of the set-piece crossings staged further north ' +
            'in late March 1945.' },

    /* ---- UK ---- */
    chainhome: { type: 'equipment', icon: '🎖️', title: 'CHAIN HOME',
      text: 'Britain\'s coastal radar chain gave early warning of incoming raids. Combined with ' +
            'the Observer Corps and a filtered plotting system, it let Fighter Command commit ' +
            'squadrons where they were needed instead of flying standing patrols.' },
    dowding: { type: 'document', icon: '📜', title: 'THE DOWDING SYSTEM',
      text: 'Air Chief Marshal Hugh Dowding built an integrated air defence network of radar, ' +
            'observers, telephone lines, sector stations and fighter squadrons. It is generally ' +
            'regarded as the first system of its kind anywhere.' },
    thefew: { type: 'radio', icon: '📻', title: '"THE FEW"',
      text: 'On 20 August 1940 Churchill told the Commons: "Never in the field of human conflict ' +
            'was so much owed by so many to so few." Aircrew of Fighter Command came from Britain ' +
            'and from Poland, Czechoslovakia, Canada, New Zealand and many other nations.' },

    alamein: { type: 'document', icon: '📜', title: 'OPERATION LIGHTFOOT',
      text: 'The Second Battle of El Alamein opened on the night of 23 October 1942 with a ' +
            'barrage from around a thousand guns. Infantry went first because they would not ' +
            'set off the anti-tank mines — hence the codename.' },
    desertrats: { type: 'photograph', icon: '📷', title: 'THE EIGHTH ARMY',
      text: 'Montgomery\'s Eighth Army was a Commonwealth force: British, Australian, New ' +
            'Zealand, South African, Indian and Greek and Free French units all fought at Alamein.' },
    ultra: { type: 'radio', icon: '📻', title: 'SIGNALS INTELLIGENCE',
      text: 'Decrypted Axis signals, known to the Allies as Ultra, revealed the supply state of ' +
            'Panzerarmee Afrika and helped target its convoys across the Mediterranean. Fuel ' +
            'shortage badly limited German mobility in the battle.' },

    marketgarden: { type: 'map', icon: '🗺️', title: 'OPERATION MARKET GARDEN',
      text: 'The plan dropped airborne troops to seize a chain of bridges while XXX Corps drove ' +
            'north along a single road to relieve them. It was the largest airborne operation ' +
            'mounted up to that point.' },
    frost: { type: 'radio', icon: '📻', title: 'THE NORTHERN RAMP',
      text: 'Only a part of 1st Airborne reached the Arnhem road bridge. Lieutenant Colonel John ' +
            'Frost\'s 2nd Battalion and attached troops held the northern end for four days ' +
            'against armour and infantry, far longer than the two days planned.' },
    arnhemcost: { type: 'document', icon: '📜', title: 'THE COST',
      text: 'Of roughly 10,000 men of 1st Airborne who landed at Arnhem, about 2,000 were ' +
            'withdrawn across the Rhine. The rest were killed or taken prisoner. The bridge ' +
            'was not held and the Rhine was not crossed there.' },

    /* ---- USSR ---- */
    order227: { type: 'document', icon: '📜', title: 'ORDER No. 227',
      text: 'Issued on 28 July 1942 and summarised as "Not one step back", the order forbade ' +
            'unauthorised retreat and established penal units and blocking detachments. It was ' +
            'read aloud to troops across the front.' },
    pavlov: { type: 'photograph', icon: '📷', title: 'A FORTIFIED HOUSE',
      text: 'A single apartment block in Stalingrad, later known as Pavlov\'s House, was held by ' +
            'a small Soviet garrison for around two months. Fighting in the city was frequently ' +
            'measured in rooms and staircases rather than streets.' },
    uranus: { type: 'map', icon: '🗺️', title: 'OPERATION URANUS',
      text: 'On 19 November 1942 Soviet forces attacked the weaker Romanian and Hungarian ' +
            'formations on the flanks rather than the German 6th Army itself. The pincers met ' +
            'four days later, trapping around 250,000 Axis troops in the city.' },

    kursk: { type: 'map', icon: '🗺️', title: 'DEFENCE IN DEPTH',
      text: 'Forewarned of the German plan, the Red Army dug eight successive defensive belts ' +
            'across the Kursk salient — trenches, minefields and anti-tank positions hundreds ' +
            'of kilometres deep — and let the offensive exhaust itself against them.' },
    t34intel: { type: 'equipment', icon: '🎖️', title: 'THE T-34',
      text: 'Sloped armour, a wide track for soft ground and a powerful gun made the T-34 one of ' +
            'the most influential tank designs of the war. Its great advantage was that it could ' +
            'be built in enormous numbers.' },
    citadel: { type: 'document', icon: '📜', title: 'OPERATION CITADEL',
      text: 'The German attack began on 5 July 1943 and was called off within weeks. After ' +
            'Kursk the German army on the Eastern Front did not mount another strategic ' +
            'offensive of that scale.' },

    berlinop: { type: 'map', icon: '🗺️', title: 'THE BERLIN OPERATION',
      text: 'The final Soviet offensive began on 16 April 1945 with over two million troops ' +
            'committed across three fronts. Berlin was encircled by 25 April.' },
    seelow: { type: 'document', icon: '📜', title: 'SEELOW HEIGHTS',
      text: 'The fortified ridge east of Berlin was assaulted from 16 April 1945. Searchlights ' +
            'meant to blind the defenders instead silhouetted the attacking troops. It took ' +
            'three days and heavy casualties to break through.' },
    reichstag: { type: 'photograph', icon: '📷', title: 'THE FLAG ON THE REICHSTAG',
      text: 'A Soviet flag was raised over the Reichstag on 30 April 1945 during the fighting. ' +
            'The famous photograph of the moment was staged and re-shot on 2 May, after the ' +
            'building had been taken.' },

    /* ---- Germany ---- */
    poland39: { type: 'document', icon: '📜', title: 'SEPTEMBER 1939',
      text: 'Germany invaded Poland on 1 September 1939. Britain and France declared war two ' +
            'days later. The Soviet Union invaded from the east on 17 September under the terms ' +
            'of the Nazi-Soviet Pact. Warsaw surrendered on 27 September.' },
    bzura: { type: 'map', icon: '🗺️', title: 'THE BATTLE OF THE BZURA',
      text: 'From 9 September 1939 the Polish Poznań and Pomorze Armies counter-attacked the ' +
            'flank of the German advance. It was the largest battle of the campaign and forced ' +
            'German forces to divert units from Warsaw before it was contained.' },
    blitzkrieg: { type: 'document', icon: '📜', title: 'A CONTESTED WORD',
      text: '"Blitzkrieg" was popularised by the foreign press rather than by German doctrine ' +
            'manuals. Historians still argue over how far 1939 represented a genuinely new ' +
            'method of war and how far it reflected Polish forces being outnumbered and ' +
            'attacked from several directions at once.' },

    rzhev: { type: 'map', icon: '🗺️', title: 'THE RZHEV SALIENT',
      text: 'The bulge in the line west of Moscow was fought over from January 1942 to March ' +
            '1943. Soviet losses across the successive Rzhev operations ran into the high ' +
            'hundreds of thousands, and the fighting was little publicised afterwards.' },
    winterwar: { type: 'equipment', icon: '🎖️', title: 'WINTER ON THE EASTERN FRONT',
      text: 'German forces entered the winter of 1941-42 without adequate cold-weather clothing, ' +
            'having expected a short campaign. Frostbite casualties were severe, and weapons and ' +
            'engines failed in temperatures far below freezing.' },
    marsop: { type: 'document', icon: '📜', title: 'OPERATION MARS',
      text: 'The Soviet offensive against the Rzhev salient launched on 25 November 1942 was ' +
            'halted with very heavy losses by German 9th Army under Walter Model. It ran at the ' +
            'same time as the far more successful encirclement at Stalingrad.' },

    volkssturm2: { type: 'photograph', icon: '📷', title: 'WHO WAS LEFT',
      text: 'Berlin was defended by a mixture of regular units, police, Volkssturm militia and ' +
            'Hitler Youth, many of them teenagers. Weapons were scarce and often obsolete or ' +
            'foreign-made.' },
    berlinfall: { type: 'document', icon: '📜', title: 'THE END IN BERLIN',
      text: 'Hitler died by suicide on 30 April 1945. The Berlin garrison surrendered on 2 May. ' +
            'Germany\'s unconditional surrender took effect on 8 May 1945.' },
    surrender: { type: 'radio', icon: '📻', title: 'AFTER THE FIGHTING',
      text: 'Millions of German soldiers entered captivity in 1945. The Nuremberg trials, which ' +
            'opened in November 1945, established a legal record of the crimes committed by the ' +
            'Nazi state and prosecuted its surviving leadership.' },

    /* ---- Japan ---- */
    wake: { type: 'document', icon: '📜', title: 'THE FIRST ATTEMPT',
      text: 'The first Japanese landing attempt on Wake, on 11 December 1941, was driven off by ' +
            'the island\'s coastal guns and aircraft, which sank two destroyers. It was a rare ' +
            'early reverse. The second attempt, on 23 December, succeeded.' },
    pacificwar: { type: 'map', icon: '🗺️', title: 'DECEMBER 1941',
      text: 'Japan attacked Pearl Harbor, the Philippines, Malaya, Hong Kong, Guam and Wake ' +
            'within roughly a day of each other. Wake lies west of the International Date Line, ' +
            'so its attack is dated 8 December locally and 7 December in Hawaii.' },
    wakepows: { type: 'document', icon: '📜', title: 'AFTER THE SURRENDER',
      text: 'The garrison included US Marines, naval personnel and civilian construction ' +
            'workers, who were taken prisoner. In October 1943 the Japanese garrison commander ' +
            'ordered the execution of 98 remaining civilian prisoners on the island. He was ' +
            'tried and executed for the crime after the war.' },

    guadalcanal: { type: 'map', icon: '🗺️', title: 'THE ISLAND OF DEATH',
      text: 'The campaign lasted from August 1942 to February 1943. Japanese troops on the ' +
            'island suffered severely from malaria, dysentery and starvation; soldiers came to ' +
            'write its name with a character meaning "starvation".' },
    hendersonfield: { type: 'document', icon: '📜', title: 'HENDERSON FIELD',
      text: 'The airfield begun by Japanese engineers and captured by US Marines in August 1942 ' +
            'was the object of the whole campaign. Japanese attacks in October 1942 to retake ' +
            'it were beaten off with heavy losses.' },
    tokyoexpress: { type: 'radio', icon: '📻', title: 'THE TOKYO EXPRESS',
      text: 'Unable to move transports by day under Allied air cover, the Japanese navy ran ' +
            'fast destroyers down "the Slot" at night to land troops and supplies. Little heavy ' +
            'equipment or food could be carried this way.' },

    peleliu: { type: 'document', icon: '📜', title: 'A CHANGE OF DOCTRINE',
      text: 'At Peleliu the garrison under Colonel Kunio Nakagawa abandoned the practice of ' +
            'contesting the beaches and mass frontal charges. Instead it fought from a prepared ' +
            'network of caves and tunnels inland, to make the battle as costly and slow as possible.' },
    cavewarfare: { type: 'map', icon: '🗺️', title: 'THE UMURBROGOL',
      text: 'The coral ridges the Americans called Bloody Nose Ridge held hundreds of mutually ' +
            'supporting caves. Naval bombardment barely touched them, and they had to be cleared ' +
            'one at a time at close range.' },
    peleliucost: { type: 'photograph', icon: '📷', title: 'THE ARGUMENT OVER PELELIU',
      text: 'Predicted to take four days, the battle lasted over two months. Around 1,800 ' +
            'Americans were killed and the garrison of roughly 11,000 was almost entirely ' +
            'destroyed. Historians have questioned since whether the island needed to be taken at all.' }
  };

  /* ===================================================================== */
  /*  POST-MISSION HISTORY + QUIZ                                          */
  /* ===================================================================== */
  TP.HISTORY = {

    usa1: {
      title: 'OMAHA BEACH',
      date: '6 June 1944',
      location: 'Normandy, German-occupied France',
      participants: 'US 1st and 29th Infantry Divisions against elements of the German 352nd and 716th Infantry Divisions',
      what: 'Allied forces landed on five Normandy beaches. At Omaha the defences were on ' +
            'bluffs overlooking the sand, much of the supporting armour sank on the run-in, and ' +
            'the first waves were pinned at the shoreline for hours.',
      outcome: 'Small groups worked up the bluffs and opened the exits by the afternoon. Omaha ' +
               'was the costliest of the five beaches, with roughly 2,400 American casualties there on the day.',
      why: 'The landings opened a second major front in western Europe and began the campaign ' +
           'that would end German control of France.',
      gameplayNote: 'The real assault involved tens of thousands of men across a six-kilometre ' +
                    'beach. Here one soldier stands in for an entire assault company.',
      quiz: [
        { q: 'On what date did the Normandy landings take place?',
          a: ['6 June 1942', '6 June 1943', '6 June 1944', '6 June 1945'], correct: 2,
          why: 'D-Day was 6 June 1944, following months of preparation and deception.' },
        { q: 'How many beaches were assaulted on D-Day?',
          a: ['Three', 'Four', 'Five', 'Seven'], correct: 2,
          why: 'Utah, Omaha, Gold, Juno and Sword — American, British and Canadian sectors.' },
        { q: 'What was the purpose of Operation Bodyguard?',
          a: ['To bomb German factories', 'To deceive Germany about where the invasion would land',
              'To supply the French Resistance', 'To clear naval mines'], correct: 1,
          why: 'The deception plan pointed at the Pas-de-Calais, holding German reserves away from Normandy.' }
      ]
    },

    usa2: {
      title: 'OPERATION COBRA',
      date: '25 July 1944',
      location: 'West of Saint-Lô, Normandy',
      participants: 'US First Army against German forces holding the bocage',
      what: 'Seven weeks after the landings the Allies were still fighting through Norman ' +
            'hedgerow country, where each small field was a separate defensive position. Cobra ' +
            'opened with a heavy bombardment to punch a hole in the line.',
      outcome: 'The front was broken open within days and American armour poured south, ' +
               'beginning the pursuit that led to the Falaise pocket and the liberation of Paris in August.',
      why: 'Cobra ended the grinding stalemate in Normandy and turned the campaign into a war ' +
           'of movement that the Allies were far better equipped to fight.',
      gameplayNote: 'Cobra was an army-level operation. The escort action shown here represents ' +
                    'the kind of small-unit fighting that made up the breakout.',
      quiz: [
        { q: 'What made fighting in the Normandy bocage so difficult?',
          a: ['Deep snow', 'Dense hedgerows on earth banks dividing every field',
              'Constant flooding', 'Thick desert dust'], correct: 1,
          why: 'Each hedged field was a walled compartment that had to be assaulted separately.' },
        { q: 'What did the "Rhino" device fitted to Allied tanks do?',
          a: ['Cleared minefields', 'Cut through hedgerow banks',
              'Laid a smokescreen', 'Towed damaged tanks'], correct: 1,
          why: 'The steel prongs let a Sherman punch through a bank instead of climbing it and exposing its belly armour.' }
      ]
    },

    usa3: {
      title: 'THE BRIDGE AT REMAGEN',
      date: '7 March 1945',
      location: 'Remagen, Rhineland, Germany',
      participants: 'US 9th Armored Division against German troops covering the crossing',
      what: 'Advancing American troops found the Ludendorff railway bridge still standing. ' +
            'German demolition charges were fired but failed to bring the span down, and the ' +
            'bridge was rushed and taken.',
      outcome: 'Allied troops crossed the Rhine weeks earlier than planned. The damaged bridge ' +
               'collapsed on 17 March, by which time pontoon bridges carried the traffic.',
      why: 'The Rhine was the last great natural barrier protecting Germany. An intact crossing ' +
           'let the Allies establish a bridgehead ahead of schedule.',
      gameplayNote: 'The capture was largely an armoured and engineer action. The defence ' +
                    'sequence here compresses several days of fighting around the bridgehead.',
      quiz: [
        { q: 'Why was the Remagen bridge so significant?',
          a: ['It was the largest bridge in Germany',
              'It was an intact bridge across the Rhine',
              'It carried the only railway to Berlin',
              'It was defended by the Tiger tank battalions'], correct: 1,
          why: 'The Rhine was the last major natural barrier into Germany, and its bridges had almost all been destroyed.' },
        { q: 'What happened when the Germans tried to demolish the bridge?',
          a: ['The charges were never laid', 'The charges fired but the span did not fall',
              'The engineers surrendered first', 'The bridge was destroyed successfully'], correct: 1,
          why: 'The demolition damaged but did not drop the bridge, and American troops seized it.' }
      ]
    },

    uk1: {
      title: 'THE BATTLE OF BRITAIN',
      date: '10 July – 31 October 1940',
      location: 'The skies over southern England',
      participants: 'RAF Fighter Command against the German Luftwaffe',
      what: 'Germany sought air superiority over southern England as a precondition for ' +
            'invasion. In August the Luftwaffe concentrated on Fighter Command airfields and ' +
            'radar stations. 18 August, later called the Hardest Day, saw the heaviest losses ' +
            'on both sides in a single day.',
      outcome: 'The Luftwaffe failed to destroy Fighter Command and switched to bombing cities ' +
               'in September. The invasion was postponed indefinitely.',
      why: 'It was Germany\'s first strategic defeat, and it kept Britain in the war as a base ' +
           'for everything that followed.',
      gameplayNote: 'No German ground troops ever landed in Britain. This mission deliberately ' +
                    'has no enemy infantry — the danger is entirely from the air.',
      quiz: [
        { q: 'What was the Luftwaffe trying to achieve in the Battle of Britain?',
          a: ['To capture London by parachute', 'Air superiority over southern England',
              'To sink the Royal Navy', 'To destroy Britain\'s coal industry'], correct: 1,
          why: 'Air superiority was the precondition for any seaborne invasion of Britain.' },
        { q: 'What advantage did the Chain Home radar network give the RAF?',
          a: ['It jammed German radios', 'It gave early warning so fighters were sent only where needed',
              'It guided bombers to Germany', 'It detected submarines'], correct: 1,
          why: 'Early warning meant Fighter Command did not have to waste its strength on standing patrols.' },
        { q: 'Which two fighters formed the backbone of RAF Fighter Command in 1940?',
          a: ['Spitfire and Hurricane', 'Mustang and Typhoon',
              'Lancaster and Wellington', 'Tempest and Meteor'], correct: 0,
          why: 'The Hurricane was the more numerous of the two; both were essential to the defence.' }
      ]
    },

    uk2: {
      title: 'THE SECOND BATTLE OF EL ALAMEIN',
      date: '23 October – 11 November 1942',
      location: 'El Alamein, Egypt',
      participants: 'Montgomery\'s Commonwealth Eighth Army against Rommel\'s Panzerarmee Afrika',
      what: 'The battle opened with a barrage from around a thousand guns. Infantry advanced ' +
            'first to clear lanes through deep minefields — the "Devil\'s Gardens" — before the ' +
            'armour could pass through.',
      outcome: 'After nearly three weeks of attrition the Axis line broke and Panzerarmee Afrika ' +
               'withdrew west, short of fuel and unable to make a stand.',
      why: 'It ended the Axis threat to Egypt and the Suez Canal, and was the first clear ' +
           'British land victory over German forces in the war.',
      gameplayNote: 'The battle involved around 200,000 Allied troops. This mission compresses ' +
                    'one small sector; its Churchill represents the experimental Kingforce tanks ' +
                    'committed later in the battle.',
      quiz: [
        { q: 'Why was the opening attack codenamed Operation Lightfoot?',
          a: ['It was launched at dawn', 'Infantry were light enough not to set off anti-tank mines',
              'It used only light tanks', 'The troops advanced without boots'], correct: 1,
          why: 'Infantry could cross the anti-tank minefields to clear lanes for the armour behind them.' },
        { q: 'What did Churchill say after El Alamein?',
          a: ['"We shall fight on the beaches"',
              '"This is not the end. It is not even the beginning of the end. But it is, perhaps, the end of the beginning."',
              '"Never was so much owed by so many to so few"',
              '"Blood, toil, tears and sweat"'], correct: 1,
          why: 'He was marking a turning point in Allied fortunes while warning that the war was far from over.' }
      ]
    },

    uk3: {
      title: 'OPERATION MARKET GARDEN',
      date: '17 – 25 September 1944',
      location: 'The Netherlands, from Eindhoven to Arnhem',
      participants: 'British 1st Airborne Division and Allied airborne troops against German forces in the Netherlands',
      what: 'Airborne troops seized a chain of bridges while XXX Corps drove north along a ' +
            'single road to relieve them. At Arnhem, the furthest bridge, only part of 1st ' +
            'Airborne reached the objective, and unexpected German armour was refitting nearby.',
      outcome: 'Lieutenant Colonel Frost\'s battalion held the northern ramp for four days ' +
               'instead of the planned two. The relief force never arrived in strength. Of about ' +
               '10,000 men landed at Arnhem, roughly 2,000 were withdrawn.',
      why: 'The failure ended Allied hopes of ending the war in 1944 and left the Netherlands ' +
           'north of the Rhine occupied through a winter of severe famine.',
      gameplayNote: 'The defence of the ramp lasted days, not minutes. Time here is heavily compressed.',
      quiz: [
        { q: 'What was Market Garden\'s objective?',
          a: ['To capture the Ruhr industrial region',
              'To seize a chain of bridges and cross the Rhine into Germany',
              'To relieve the siege of Antwerp',
              'To destroy the German rocket sites'], correct: 1,
          why: 'The plan was to open a route across the Rhine and outflank the German defences.' },
        { q: 'Why is Arnhem often called "a bridge too far"?',
          a: ['The bridge was destroyed before the landings',
              'It was the last and furthest objective, and could not be held long enough for relief to arrive',
              'The troops landed on the wrong bridge',
              'It was too narrow for tanks'], correct: 1,
          why: 'The ground force could not reach the furthest bridge in time, and the airborne troops there were overwhelmed.' },
        { q: 'Roughly what proportion of the airborne troops at Arnhem made it back?',
          a: ['About one in five', 'About half', 'Almost all', 'About nine in ten'], correct: 0,
          why: 'Roughly 2,000 of about 10,000 were withdrawn; the rest were killed or captured.' }
      ]
    },

    ussr1: {
      title: 'THE BATTLE OF STALINGRAD',
      date: '23 August 1942 – 2 February 1943',
      location: 'Stalingrad, on the Volga',
      participants: 'Soviet 62nd and 64th Armies against the German 6th Army and Axis allies',
      what: 'German forces reached the city in August 1942 and fought into it street by street. ' +
            'Soviet troops held narrow strips of the west bank, resupplied across the Volga ' +
            'under fire, and contested individual buildings for weeks.',
      outcome: 'On 19 November Soviet forces attacked the weaker flanks and encircled around ' +
               '250,000 Axis troops. The surrounded 6th Army surrendered in early February 1943.',
      why: 'It destroyed an entire German field army and marked the point after which German ' +
           'forces in the east were broadly in retreat.',
      gameplayNote: 'The battle lasted more than five months. This mission depicts one factory ' +
                    'sector on a single day.',
      quiz: [
        { q: 'What did Order No. 227 of July 1942 demand?',
          a: ['Immediate evacuation of the city', 'No unauthorised retreat — "Not one step back"',
              'Surrender of all officers', 'Destruction of all bridges'], correct: 1,
          why: 'The order forbade retreat without permission and created penal units and blocking detachments.' },
        { q: 'How did Operation Uranus succeed in trapping the German 6th Army?',
          a: ['By a frontal assault on the city centre',
              'By attacking the weaker Axis allied armies guarding the flanks',
              'By landing paratroops behind the lines',
              'By cutting the Volga supply route'], correct: 1,
          why: 'Soviet forces struck the Romanian and Hungarian formations on the flanks and closed a pincer behind the city.' },
        { q: 'Why was fighting in Stalingrad so different from open-country warfare?',
          a: ['Tanks were more effective in the streets',
              'Combat was at very close range, often room by room, reducing the value of artillery and air power',
              'Neither side used infantry',
              'Fighting stopped every night'], correct: 1,
          why: 'The Soviets deliberately kept close to German lines to blunt German artillery and air superiority.' }
      ]
    },

    ussr2: {
      title: 'THE BATTLE OF KURSK',
      date: '5 July – 23 August 1943',
      location: 'The Kursk salient, western USSR',
      participants: 'Soviet Central and Voronezh Fronts against German Army Groups Centre and South',
      what: 'Forewarned of the German plan, the Red Army dug eight defensive belts across the ' +
            'salient and let Operation Citadel wear itself down against them before counter-attacking. ' +
            'The clash near Prokhorovka on 12 July involved large armoured formations on both sides.',
      outcome: 'The German offensive was called off within weeks. Soviet counter-offensives ' +
               'followed and retook Orel, Belgorod and Kharkov.',
      why: 'After Kursk the German army never mounted another major strategic offensive in the ' +
           'east. The initiative passed permanently to the Soviet side.',
      gameplayNote: 'Scale is greatly reduced: thousands of tanks were engaged across the ' +
                    'salient, not the handful shown here.',
      quiz: [
        { q: 'How did the Red Army prepare for the German attack at Kursk?',
          a: ['By withdrawing east of the Don',
              'By building deep belts of trenches, mines and anti-tank defences',
              'By attacking first with all reserves',
              'By flooding the region'], correct: 1,
          why: 'Defence in depth absorbed the offensive before the Soviet counter-attack went in.' },
        { q: 'What was the strategic result of Kursk?',
          a: ['Germany regained the initiative in the east',
              'Germany never launched another major eastern offensive',
              'The front stayed unchanged until 1945',
              'The Soviets sued for peace'], correct: 1,
          why: 'Kursk exhausted German offensive strength; from then on they were reacting to Soviet attacks.' }
      ]
    },

    ussr3: {
      title: 'THE BATTLE OF BERLIN',
      date: '16 April – 2 May 1945',
      location: 'Berlin and the Oder front, Germany',
      participants: 'Soviet 1st Belorussian, 1st Ukrainian and 2nd Belorussian Fronts against the remaining German forces',
      what: 'The offensive opened with an assault on the fortified Seelow Heights, which took ' +
            'three days and heavy casualties to break. Berlin was encircled by 25 April and ' +
            'cleared block by block by assault groups using grenades and satchel charges.',
      outcome: 'Hitler died by suicide on 30 April. The Berlin garrison surrendered on 2 May, ' +
               'and Germany surrendered unconditionally on 8 May 1945.',
      why: 'It ended the war in Europe and shaped the division of Germany and the map of the ' +
           'Cold War that followed.',
      gameplayNote: 'Over two million Soviet troops took part. This mission shows a single ' +
                    'street in the final assault.',
      quiz: [
        { q: 'What natural obstacle had to be taken before Berlin could be reached from the east?',
          a: ['The Rhine', 'The Seelow Heights above the Oder',
              'The Harz mountains', 'The Spree forest'], correct: 1,
          why: 'The fortified ridge east of the city cost three days of fighting and heavy losses to break through.' },
        { q: 'When did Germany surrender unconditionally?',
          a: ['30 April 1945', '2 May 1945', '8 May 1945', '2 September 1945'], correct: 2,
          why: 'The Berlin garrison surrendered on 2 May; the general German surrender took effect on 8 May 1945.' },
        { q: 'What is true of the famous photograph of the flag over the Reichstag?',
          a: ['It was taken during the assault on 30 April',
              'It was staged and re-shot on 2 May after the building was taken',
              'It was painted, not photographed',
              'It shows the Brandenburg Gate'], correct: 1,
          why: 'A flag was raised during the fighting, but the well-known image was recreated for the camera afterwards.' }
      ]
    },

    ger1: {
      title: 'THE INVASION OF POLAND',
      date: '1 – 27 September 1939',
      location: 'Poland',
      participants: 'German Army Groups North and South against the Polish Army; Soviet forces invaded from the east on 17 September',
      what: 'Germany invaded on 1 September 1939. Britain and France declared war two days ' +
            'later. From 9 September Polish armies counter-attacked across the Bzura against the ' +
            'German flank — the largest battle of the campaign — before being encircled.',
      outcome: 'Warsaw surrendered on 27 September. Poland was partitioned between Germany and ' +
               'the Soviet Union under the terms of their August 1939 pact.',
      why: 'The invasion began the Second World War in Europe. The occupation that followed was ' +
           'exceptionally brutal, and Polish civilian deaths ran into the millions.',
      gameplayNote: 'This mission follows front-line soldiers of the German Army. It does not ' +
                    'depict or endorse the policies of the Nazi state, whose occupation of ' +
                    'Poland involved mass atrocities against civilians.',
      quiz: [
        { q: 'On what date did Germany invade Poland?',
          a: ['1 September 1938', '1 September 1939', '3 September 1939', '1 October 1939'], correct: 1,
          why: 'The invasion began on 1 September 1939; Britain and France declared war on 3 September.' },
        { q: 'What happened on 17 September 1939?',
          a: ['Warsaw surrendered', 'The Soviet Union invaded Poland from the east',
              'Britain landed troops in Poland', 'Germany declared war on France'], correct: 1,
          why: 'The Soviet invasion followed the secret protocol of the Nazi-Soviet Pact signed in August 1939.' }
      ]
    },

    ger2: {
      title: 'THE RZHEV SALIENT',
      date: 'January 1942 – March 1943',
      location: 'Rzhev, west of Moscow',
      participants: 'German 9th Army against successive Soviet offensives',
      what: 'The bulge in the line west of Moscow was attacked repeatedly for over a year. ' +
            'Operation Mars, launched on 25 November 1942, was halted with very heavy Soviet ' +
            'losses at the same time as the far more successful encirclement at Stalingrad.',
      outcome: 'German forces held the salient through the winter but withdrew from it in March ' +
               '1943 to shorten the line. Losses on both sides were enormous.',
      why: 'The Rzhev battles tied down large forces for little ground and were long ' +
           'under-reported. Soviet historians later called the fighting there a meat grinder.',
      gameplayNote: 'This mission follows ordinary German soldiers in a defensive battle. It ' +
                    'does not depict or endorse Nazi ideology.',
      quiz: [
        { q: 'What was Operation Mars?',
          a: ['A German attack on Moscow',
              'A Soviet offensive against the Rzhev salient in November 1942',
              'A German withdrawal plan',
              'An airborne landing behind German lines'], correct: 1,
          why: 'It ran alongside the Stalingrad encirclement but was halted with very heavy Soviet losses.' },
        { q: 'Why were German troops so badly affected by the first winter in the USSR?',
          a: ['They had no rifles', 'They lacked winter clothing, having expected a short campaign',
              'They ran out of ammunition', 'Their tanks were too heavy for snow'], correct: 1,
          why: 'Planning had assumed victory before winter, so cold-weather equipment was not provided in time.' }
      ]
    },

    ger3: {
      title: 'THE FALL OF BERLIN',
      date: '16 April – 2 May 1945',
      location: 'Berlin, Germany',
      participants: 'Remaining German units, Volkssturm militia and Hitler Youth against Soviet forces',
      what: 'Berlin was encircled on 25 April 1945. Its defenders included regular troops but ' +
            'also police, poorly equipped Volkssturm militia raised from men aged 16 to 60, and ' +
            'teenagers of the Hitler Youth. Fighting was street by street.',
      outcome: 'Hitler died by suicide on 30 April. The garrison surrendered on 2 May 1945. ' +
               'Germany surrendered unconditionally on 8 May.',
      why: 'The defence of Berlin could not change the outcome. It added heavily to civilian ' +
           'and military casualties in a war that was already decided.',
      gameplayNote: 'This mission follows soldiers in a battle their leadership had already ' +
                    'lost. It does not depict or endorse Nazi ideology, and the regime\'s crimes ' +
                    'are matters of established historical record.',
      quiz: [
        { q: 'Who made up much of Berlin\'s defence in April 1945?',
          a: ['Fresh armoured divisions', 'Volkssturm militia and Hitler Youth alongside regular units',
              'Allied prisoners of war', 'Naval infantry from the Baltic fleet'], correct: 1,
          why: 'The Volkssturm conscripted men from 16 to 60 with minimal training and equipment.' },
        { q: 'When did the Berlin garrison surrender?',
          a: ['20 April 1945', '30 April 1945', '2 May 1945', '8 May 1945'], correct: 2,
          why: 'The garrison surrendered on 2 May; the general German surrender took effect on 8 May 1945.' }
      ]
    },

    jpn1: {
      title: 'THE CAPTURE OF WAKE ISLAND',
      date: '8 – 23 December 1941',
      location: 'Wake Island, central Pacific',
      participants: 'Japanese naval landing forces against a US Marine, Navy and civilian garrison',
      what: 'Wake was attacked within a day of Pearl Harbor. The first landing attempt on 11 ' +
            'December was driven off by coastal guns and aircraft, which sank two destroyers. ' +
            'A second and much stronger attempt on 23 December succeeded.',
      outcome: 'The garrison surrendered after a day of fighting. Military personnel and ' +
               'civilian construction workers were taken prisoner.',
      why: 'The first repulse was a rare early setback for Japan, and the defence became widely ' +
           'known in the United States. In October 1943 the Japanese commander on Wake ordered ' +
           'the execution of 98 remaining civilian prisoners; he was tried and executed for it after the war.',
      gameplayNote: 'This mission follows soldiers of the Imperial Japanese Army. It does not ' +
                    'endorse Japanese militarism, and wartime atrocities are matters of ' +
                    'established historical record.',
      quiz: [
        { q: 'What happened during the first Japanese landing attempt on Wake?',
          a: ['It succeeded immediately', 'It was driven off, and two destroyers were sunk',
              'It was cancelled by a storm', 'The garrison surrendered without fighting'], correct: 1,
          why: 'The 11 December attempt was repulsed by coastal guns and the island\'s few aircraft.' },
        { q: 'Why is Wake\'s attack dated 8 December while Pearl Harbor\'s is 7 December?',
          a: ['The attacks were a day apart', 'Wake lies west of the International Date Line',
              'Records were lost', 'Wake was attacked twice'], correct: 1,
          why: 'The two attacks were nearly simultaneous, but the date line puts Wake a calendar day ahead.' }
      ]
    },

    jpn2: {
      title: 'THE GUADALCANAL CAMPAIGN',
      date: '7 August 1942 – 9 February 1943',
      location: 'Guadalcanal, Solomon Islands',
      participants: 'Imperial Japanese Army and Navy against US Marine and Army forces',
      what: 'US Marines landed in August 1942 and captured the airfield the Japanese were ' +
            'building, renaming it Henderson Field. Japanese troops were fed onto the island in ' +
            'small night convoys and attacked the perimeter repeatedly, notably in October 1942.',
      outcome: 'The attacks failed. Unable to supply the island, Japan evacuated its surviving ' +
               'troops in February 1943. Disease and starvation caused as many deaths as combat.',
      why: 'It was Japan\'s first major loss of ground in the Pacific and the point at which ' +
           'the initiative began to pass to the Allies.',
      gameplayNote: 'This mission follows soldiers of the Imperial Japanese Army and does not ' +
                    'endorse Japanese militarism. Its Type 97 represents Japanese tank actions ' +
                    'elsewhere in the October fighting; the southern Henderson Field attack was infantry-led.',
      quiz: [
        { q: 'What made Guadalcanal strategically important?',
          a: ['Its oil reserves', 'The airfield being built there',
              'Its deep-water harbour', 'Its position on the route to Australia only'], correct: 1,
          why: 'Control of the airfield, renamed Henderson Field, decided who could operate aircraft over the region.' },
        { q: 'What was the "Tokyo Express"?',
          a: ['A Japanese bomber squadron', 'Night destroyer runs delivering troops and supplies',
              'A code-breaking unit', 'A supply railway in Japan'], correct: 1,
          why: 'Allied air cover made daylight transport impossible, so fast destroyers ran at night — carrying little heavy equipment or food.' },
        { q: 'Besides combat, what caused very heavy Japanese losses on Guadalcanal?',
          a: ['Naval bombardment only', 'Disease and starvation',
              'Friendly fire', 'Extreme cold'], correct: 1,
          why: 'Malaria, dysentery and starvation were so severe that soldiers wrote the island\'s name with a character meaning "starvation".' }
      ]
    },

    jpn3: {
      title: 'THE BATTLE OF PELELIU',
      date: '15 September – 27 November 1944',
      location: 'Peleliu, Palau Islands',
      participants: 'Japanese garrison under Colonel Kunio Nakagawa against the US 1st Marine Division and 81st Infantry Division',
      what: 'The garrison abandoned the earlier practice of contesting the beaches and mounting ' +
            'mass frontal charges. Instead it fought from a prepared network of caves and ' +
            'tunnels in the coral ridges inland, designed to make every yard costly.',
      outcome: 'Predicted to take four days, the battle lasted over two months. Around 1,800 ' +
               'Americans were killed and the garrison of roughly 11,000 was almost entirely destroyed.',
      why: 'Peleliu set the pattern for the later defensive battles at Iwo Jima and Okinawa. ' +
           'Historians have since questioned whether the island needed to be taken at all.',
      gameplayNote: 'This mission follows soldiers of the Imperial Japanese Army and does not ' +
                    'endorse Japanese militarism.',
      quiz: [
        { q: 'How did Japanese defensive tactics change at Peleliu?',
          a: ['They defended only the beaches',
              'They fought from caves and tunnels inland instead of charging or holding the shoreline',
              'They abandoned the island without fighting',
              'They relied entirely on air attack'], correct: 1,
          why: 'Defence in depth from prepared caves was designed to prolong the battle and inflict maximum cost.' },
        { q: 'How long was the battle expected to last, and how long did it take?',
          a: ['Four days; over two months', 'One week; two weeks',
              'One month; six weeks', 'Two days; five days'], correct: 0,
          why: 'The four-day prediction was badly wrong — organised resistance continued into late November 1944.' }
      ]
    }
  };

  TP.getHistory = function (missionId) { return TP.HISTORY[missionId]; };
  TP.getIntel = function (id) { return TP.INTEL[id]; };

  /* XP awards */
  TP.XP = {
    quizCorrect: 100,
    quizPerfect: 100,
    intel: 50,
    missionComplete: 200
  };

})(window);
