/* =========================================================================
   TURNING POINT — playable nations
   Country choice drives soldier art, weapons, vehicles, campaign, enemies
   and a gameplay trait. It is never "just a flag swap".
   ========================================================================= */
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});

  TP.COUNTRIES = {
    usa: {
      id: 'usa',
      name: 'UNITED STATES',
      short: 'USA',
      flag: '🇺🇸',
      adjective: 'American',
      army: 'U.S. Army',
      accent: '#4a6fa5',
      accent2: '#b23b3b',
      years: '1941 – 1945',
      desc: 'Late to the war and enormously supplied. American infantry fought through ' +
            'the hedgerows of Normandy to the Rhine, backed by overwhelming air power.',
      trait: {
        name: 'AIR SUPERIORITY',
        text: 'One extra air-support call per mission. Strikes arrive faster.',
        airStrikeBonus: 1,
        airStrikeDelay: 0.75
      },
      palette: {
        uniform: '#6e6f4e', uniformDark: '#4a4b33', uniformLight: '#83845e',
        helmet:  '#5b6046', helmetDark: '#3b4030', helmetRim: '#767c5c',
        webbing: '#a2966f', webbingDark: '#6f6549',
        boots:   '#463629', pack: '#6a5f45', packDark: '#4a412e',
        skin:    '#c9976f', skinDark: '#9d7150',
        detail:  '#8f8a63'
      },
      helmetStyle: 'm1',
      netting: true,
      weapons: { primary: ['m1garand', 'thompson'], secondary: 'm1911' },
      mg: 'bar',
      tanks: ['sherman'],
      aircraft: ['p51', 'b17'],
      enemyOf: ['ger', 'jpn']
    },

    uk: {
      id: 'uk',
      name: 'UNITED KINGDOM',
      short: 'UK',
      flag: '🇬🇧',
      adjective: 'British',
      army: 'British Army',
      accent: '#3f5f8f',
      accent2: '#c0392b',
      years: '1939 – 1945',
      desc: 'In the war from the first day to the last. British and Commonwealth troops ' +
            'held the sky over Britain, broke the Axis in the desert, and returned to Europe.',
      trait: {
        name: 'STEADY AIM',
        text: 'Reduced weapon sway and recoil. Carries an extra smoke grenade.',
        spreadMul: 0.8,
        recoilMul: 0.75,
        smokeBonus: 1
      },
      palette: {
        uniform: '#7a6f52', uniformDark: '#544c37', uniformLight: '#8f8464',
        helmet:  '#6c6b4b', helmetDark: '#494a33', helmetRim: '#87865f',
        webbing: '#a9a884', webbingDark: '#767559',
        boots:   '#3b2e24', pack: '#8a8464', packDark: '#5f5a44',
        skin:    '#c9976f', skinDark: '#9d7150',
        detail:  '#9a9370'
      },
      helmetStyle: 'brodie',
      netting: true,
      weapons: { primary: ['lee_enfield', 'sten'], secondary: 'webley' },
      mg: 'bren',
      tanks: ['churchill'],
      aircraft: ['spitfire'],
      enemyOf: ['ger']
    },

    ussr: {
      id: 'ussr',
      name: 'SOVIET UNION',
      short: 'USSR',
      flag: '🇷🇺',
      adjective: 'Soviet',
      army: 'Red Army',
      accent: '#b03a2e',
      accent2: '#d4a017',
      years: '1941 – 1945',
      desc: 'The war\'s largest and costliest front. The Red Army absorbed the invasion ' +
            'of 1941, held Stalingrad, and fought westward to Berlin.',
      trait: {
        name: 'RESILIENCE',
        text: 'Higher maximum health. Carries an extra fragmentation grenade.',
        healthBonus: 25,
        fragBonus: 1
      },
      palette: {
        uniform: '#6d6349', uniformDark: '#4a4230', uniformLight: '#847a5c',
        helmet:  '#4e5739', helmetDark: '#333a26', helmetRim: '#68724d',
        webbing: '#6f5637', webbingDark: '#4b3a25',
        boots:   '#3a2d22', pack: '#7b6b4c', packDark: '#544936',
        skin:    '#c9976f', skinDark: '#9d7150',
        detail:  '#8a7f5d'
      },
      helmetStyle: 'ssh40',
      netting: false,
      weapons: { primary: ['mosin', 'ppsh41'], secondary: 'tt33' },
      mg: 'dp28',
      tanks: ['t34'],
      aircraft: ['il2'],
      enemyOf: ['ger']
    },

    ger: {
      id: 'ger',
      name: 'GERMANY',
      short: 'GER',
      flag: '🇩🇪',
      adjective: 'German',
      army: 'Wehrmacht (German Army)',
      accent: '#6d7b6a',
      accent2: '#8c7a3f',
      years: '1939 – 1945',
      desc: 'The aggressor of 1939. These missions follow ordinary front-line soldiers of ' +
            'the German Army through the campaigns their leadership began — and lost.',
      note: 'Presented as military history. The game does not depict or endorse Nazi ideology or symbols.',
      trait: {
        name: 'DRILL DISCIPLINE',
        text: 'Faster reloads and quicker weapon handling.',
        reloadMul: 0.78,
        swapMul: 0.75
      },
      palette: {
        uniform: '#5c6355', uniformDark: '#3d423a', uniformLight: '#727a68',
        helmet:  '#4f554a', helmetDark: '#333831', helmetRim: '#666d5e',
        webbing: '#2f2b26', webbingDark: '#1d1a17',
        boots:   '#2a2420', pack: '#5a5344', packDark: '#3b362c',
        skin:    '#c9976f', skinDark: '#9d7150',
        detail:  '#7d8273'
      },
      helmetStyle: 'stahlhelm',
      netting: false,
      weapons: { primary: ['kar98k', 'mp40'], secondary: 'luger' },
      mg: 'mg42',
      tanks: ['panzer4', 'tiger1'],
      aircraft: ['ju87'],
      enemyOf: ['ussr', 'uk', 'usa']
    },

    jpn: {
      id: 'jpn',
      name: 'JAPAN',
      short: 'JPN',
      flag: '🇯🇵',
      adjective: 'Japanese',
      army: 'Imperial Japanese Army',
      accent: '#b8443f',
      accent2: '#d8d0c0',
      years: '1941 – 1945',
      desc: 'A island-by-island war across the Pacific. These missions follow infantry of ' +
            'the Imperial Japanese Army through campaigns that turned from advance to defence.',
      note: 'Presented as military history. The game does not glorify militarism or wartime atrocities.',
      trait: {
        name: 'FORCED MARCH',
        text: 'Greater stamina and a faster sprint.',
        staminaBonus: 40,
        sprintMul: 1.12
      },
      palette: {
        uniform: '#8a7c52', uniformDark: '#5f5537', uniformLight: '#a19267',
        helmet:  '#6a6440', helmetDark: '#45412a', helmetRim: '#847d53',
        webbing: '#7a5a34', webbingDark: '#523c22',
        boots:   '#4a3a28', pack: '#7f7048', packDark: '#564b31',
        skin:    '#c9976f', skinDark: '#9d7150',
        detail:  '#9d9066'
      },
      helmetStyle: 'type90',
      netting: false,
      weapons: { primary: ['arisaka', 'type100'], secondary: 'nambu' },
      mg: 'type99',
      tanks: ['chiha'],
      aircraft: ['zero'],
      enemyOf: ['usa']
    }
  };

  TP.COUNTRY_ORDER = ['usa', 'uk', 'ussr', 'ger', 'jpn'];

  TP.getCountry = function (id) { return TP.COUNTRIES[id]; };

})(window);
