(function (root) {
  "use strict";
  const stop = new Set("a an and are as at be been being but by can could did do does doing for from had has have how i if in into is it its may me might my no not of on or our shall should so than that the their them then there these they this those to too under up us was we were what when where which who why will with would you your act section".split(" "));
  const norm = s => String(s || "").normalize("NFKC").replace(/[’‘]/g, "'").replace(/[^\p{L}\p{N}]+/gu, " ").toLowerCase().trim();
  const tokenize = s => {
    const text=String(s||'').normalize('NFKC');
    if(/[\u0130\u03A3]/.test(text))return norm(s).split(/ +/).filter(Boolean);
    if(/[^\x00-\x7f\u00a0\u00a7\u00b6\u00a9\u00ae\u2010-\u202f\u20ac\u2212]/.test(text))
      return text.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
    return text.toLowerCase().match(/[a-z0-9]+/g)||[];
  };
  const clean = s => String(s || "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*_#`]/g, " ").replace(/\s{2,}|[^\S ]/g," ").trim();
  const nameNorm = s => norm(s).replace(/^the /, "").replace(/ act$/, "");
  const keyOf = (e, index) => {
    if (e.t === "bill") return e.page;
    if (e.t === "section") return e.slug + "#" + e.anchor;
    if (e.t === "page") return "@" + e.slug;
    if (e.t === "card") return "%" + e.place + "/" + e.card;
    if (e.t === "note") return e.slug + "#note:" + e.note;
    if (e.t === "bullet") return e.slug + "#bullet:" + index;
    return null;
  };
  function documents(data,cards,aliases){return finish(buildSources(data,cards,aliases));}
  function* buildSources(data,cards,aliases){
    const bills = new Map(data.searchIndex.filter(e => e.t === "bill").map(e => [e.page, e]));
    const notes = new Map((data.notes?.sections || []).map(n => [n.anchor, n.body]));
    const collect = (e, i) => {
      const key = keyOf(e, i);
      const common = { key, id: key, type: e.t, title: e.title, context: e.context || "", name: e.name || "", parent: "", aliases: "", body: e.t==="bill"?clean(e.text):"" };
      if (e.t === "bill") return { ...common, bill: e.page, aliases: (aliases[e.page] || []).join(" ") };
      if (e.t === "section") {
        const s = data.bills[e.slug]?.sections.find(s => s.anchor === e.anchor);
        const b = bills.get(e.slug);
        if (!s || !b) throw Error("Missing public section " + key);
        return { ...common, bill: e.slug, title: clean(e.title), body: clean(cleanBody(s.body)), parent: b.title, source: s.body };
      }
      if (e.t === "page") return { ...common, body: clean(data.pages[e.slug].markdown), source: data.pages[e.slug].markdown };
      if (e.t === "note" || e.t === "bullet") return { ...common, bill: e.slug, parent: bills.get(e.slug)?.title || "", body: clean(e.t === "note" ? notes.get(e.note) : e.text) };
      throw Error("Unsupported search result type " + e.t);
    };
    const docs=[];
    for(let i=0;i<data.searchIndex.length;i++){
      if(i&&!(i%44))yield;
      docs.push(collect(data.searchIndex[i],i));
    }
    for (const [place, list] of Object.entries(cards.places)) for (const c of list) {
      const key = "%" + place + "/" + c.id;
      docs.push({ key, id: key, type: "card", bill: c.page, context: "", title: c.headline, body: clean((c.today || "") + " " + c.after), parent: c.bill, aliases: "", name: "" });
    }
    if (new Set(docs.map(d => d.key)).size !== docs.length) throw Error("Duplicate search destinations");
    return docs;
  }
  function sourcePassages(data, cards, docs, links) {
    const byKey = new Map(docs.map(d => [d.key, d]));
    const bills = new Map(data.agenda.categories.flatMap(c => c.bills).map(b => [b.page, b]));
    const passages = [];
    const sentences = b => (b.overview?.summary || b.plan_summary || "").split(/(?<=[.!?])\s+/);
    for (const b of bills.values()) {
      const arr = [...sentences(b), ...(b.overview?.bullets || [])];
      for (const [i, text] of arr.entries()) if (text.trim()) passages.push({ key: b.page, id: b.page + "!" + i, body: clean(text) });
    }
    for (const l of links) {
      const b = bills.get(l.bill);
      let text;
      if (l.source === "bullet") text = b?.overview?.bullets[l.index];
      else if (l.source === "summary") text = sentences(b).find(s => s.includes(l.contains));
      else if (l.source === "card") {
        const c = cards.places[l.place]?.find(c => c.id === l.card);
        if (c?.page !== l.bill) throw Error("Card provenance drift: " + l.bill);
        text = c.headline + " " + c.after;
      }
      if (!text || text !== l.sourceText) throw Error("Search passage drift: " + l.bill + " / " + l.source);
      for (const [i, t] of l.targets.entries()) {
        const d = byKey.get(t.key);
        if (!d || d.bill !== l.bill || !norm(cleanBody(d.source)).includes(norm(t.evidence))) throw Error("Search section evidence drift: " + t.key);
        passages.push({ key: d.key, id: d.key + "!link" + i + "-" + passages.length, body: clean(text), evidence: t.evidence });
      }
    }
    for (const d of docs.filter(d => d.type === "card")) passages.push({ key: d.key, id: d.key + "!card", body: d.body });
    return passages;
  }
  function expand(docs, passages) {
    const byKey = new Map(docs.map(d => [d.key, d]));
    return passages.map(p => {
      const d = byKey.get(p.key);
      if (!d) throw Error("Missing passage destination " + p.key);
      return { ...d, ...p };
    });
  }
  function cleanBody(original){
    let text=original;
    if(text.includes("~~"))text=text.replace(/~~[\s\S]+?~~/g,"");
    if(text.includes("]("))text=text.replace(/\[([^\]]+)\]\([^)]+\)/g,"$1");
    if(/[*_`]/.test(text))text=text.replace(/[*_`]/g,"");
    return text;
  }
  function legalPassages(docs){return finish(slicePassages(docs));}
  function* slicePassages(docs) {
    let count=0;
    const passages = [];
    for (const d of docs) {
      if (d.type !== "section" && d.type !== "page") continue;
      if(!(++count%36))yield;
      const body = cleanBody(d.source)
        .replace(/^\s*\|?\s*:?-{3,}[-|: ]*$/gm, " ")
        .replace(/^\s*(?:>\s*)*(?:\d+[A-Za-z]?\.|[-*])\s+/gm, "")
        .replace(/^>\s?/gm, "").replace(/\s*\|\s*/g, " ")
        .replace(/\s{2,}|[^\S ]/g," ").trim();
      const start=[0];
      for(let pos=body.indexOf(' ');pos!==-1;pos=body.indexOf(' ',pos+1))start.push(pos+1);
      for(let i=0;i<start.length;i+=130){
        const end=i+180>=start.length?body.length:start[i+180]-1;
        passages.push({...d,id:d.key+'~'+i,body:body.slice(start[i],end)});
        if(end===body.length)break;
      }
    }
    return passages;
  }
  function fingerprint(docs){return finish(sourceChecksum(docs));}
  function* sourceChecksum(docs) {
    let position=0;
    let h = 2166136261;
    for (const d of docs) {
      if(!(++position%75))yield;
      const text = JSON.stringify([d.key, d.id, d.title, d.name, d.body, d.parent, d.aliases, d.bill, d.type, d.context]);
      for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    }
    return (h >>> 0).toString(16);
  }
/*
Spelling protection adapted from Open English Wordnet 2025 (https://en-word.net/downloads).
Copyright 2019-present, The Open English WordNet Team. Derived from Princeton University WordNet.
CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ . Original license notice below.
Changes include selecting English word forms and retaining neighbors of public search vocabulary.
Source https://github.com/globalwordnet/english-wordnet/tree/2025-edition
  1 This software and database is being provided to you, the LICENSEE, by
  2 the Open English Wordnet team under the Creative Commons Attribution 4.0
  3 International License (CC-BY 4.0).
  4
  5 Open English Wordnet 2023 Copyright 2023 by the Open English Wordnet team.
  6
  7 Permission to use, copy, modify and distribute this software and
  8 database and its documentation for any purpose and without fee or
  9 royalty is hereby granted, provided that you agree to comply with
  10 the following copyright notice and statements, including the disclaimer,
  11 and that the same appear on ALL copies of the software, database and
  12 documentation, including modifications that you make for internal
  13 use or for distribution.
  14
  15 WordNet 3.1 Copyright 2011 by Princeton University.  All rights reserved.
  16
  17 THIS SOFTWARE AND DATABASE IS PROVIDED "AS IS" AND PRINCETON
  18 UNIVERSITY MAKES NO REPRESENTATIONS OR WARRANTIES, EXPRESS OR
  19 IMPLIED.  BY WAY OF EXAMPLE, BUT NOT LIMITATION, PRINCETON
  20 UNIVERSITY MAKES NO REPRESENTATIONS OR WARRANTIES OF MERCHANT-
  21 ABILITY OR FITNESS FOR ANY PARTICULAR PURPOSE OR THAT THE USE
  22 OF THE LICENSED SOFTWARE, DATABASE OR DOCUMENTATION WILL NOT
  23 INFRINGE ANY THIRD PARTY PATENTS, COPYRIGHTS, TRADEMARKS OR
  24 OTHER RIGHTS.
  25
  26 The name of Princeton University or Princeton may not be used in
  27 advertising or publicity pertaining to distribution of the software
  28 and/or database.  Title to copyright in this software, database and
  29 any associated documentation shall at all times remain with
  30 Princeton University and LICENSEE agrees to preserve same.

*/
  const variants=new Set("aback abase abasement abasic abate abatis abbe abbreviated abed abele abet abetter abide abiding abience abient abject abjection ablated ably abode aborad abort abought abound abridged abridger abridgment abrogate absorber abuser abut abye academia accede accented accenting accessary accursed accuse accuser ache achiever aching acknowledgement acme acne acned acold acorn acquaintance acquirer acrid acritical actin actinon activate acuate adapt adapter adaption addend adder addible addictive addled addrest adduction adept adience adit adjudicator adjudicatory adjuster admix adoptee adopter adpressed adsorb adsorption adust advancer advert advertize advertizement advertizer advertizing advisee adynamic aerial aerified aerify aery aesthesia aesthetics afar afeared affair affaire affective affirmer afield afire afloat afoot afresh afters afterwards agate agave ageing aggrieve agility agio aglow agog agon agone aground ague ahem ahistorical ailing aired airing airlike airplane airpost airs airt airy akin alar alarum alary alate alated alder alee algin alight alikeness aline allele alley allice allis allocution allowably alloy alloyed ally alms aloe altar alterative altercate altercation alternation altitude alto aluminium amain amass amble ament amide amine amir amiss ammobium ammoniac amortisation ample amply amuse amused amusing amusive amylum anaesthesia anal analyse analyser analyzed analyzer anele anergy anesthetic anger angle anile anima anion anise anklet anneal annexa annexe announcer annuli annum anode anole anon answerer ante antennae antennal anterior anther antic antidepressant antonymous anyways aortal apace apar aper aperiodic apices apiece apolitical appal appeasable appeasing apple applier appose apposition appraise appreciate apprehender apprenticed apprisal approver approximate apse aptly arame arbitrager arbor arbour arced arch arched archery archine archives areal areca arena argent arguer argus aria arid aright aril ariose arity armet armful arming armless armrest aroid arouse arrant arras arrester arriver arrogation arrow arse arson artefact artel articled articular articulatio artisan arty arum ascent asea asepsis asexual ashore ashy asker askew asleep asocial assay assembler assenting asserter assessee assort assorted assuring aster astern astringency astringent asynchronous atar athletics atoll atom atone atopy atoxic atrial atrip attache attacker attain attaint attempter attendee attender attenuate attester atypical atypically audibly audile audition auditive auditory aught aunty aural auspice auspicious authenticated authorisation authorised authoriser authorizer automate automaton autotomy avenge aver averred averse aversion avid avocational avower awake awed aweigh awful awfully awfulness awhile awing awned awning awny awry axes axle axone azide baas baba babe babel babied babu bach backdate backer backward bacon bade badger bagged bagger bailey bairn bait baiting bake baked baker baking balancer baldy bale balk balker balking ball ballet ballistics ballup bally balm banal banded banding bandy bane bang banger banging bani banker banning banns banter banting barb barbed barbel barber bard barde bared barely barf bargainer barge baric baring bark barker barm barmier barmy baron barrels barren barrow barye basement baseness bash basics basil basin bask bass basset bassi bassist bast baste baster basting bate bated bath bather batman bats batter batting battle batwing baud baulk bawd bawl bawler beach bead beaded beading beads beady beagle beak beaker beam beaming bean bearable beard beast beater beating beau beaut beck bedder bedside beech beefy beep beer beet befuddle begat begged begum behaviour behavioural belated belay belch belie believer believing belle belling bellow bellows belly belt belting belying bend bended bending bends benefic benefitting bent benzine berm berth beset besetting besot beta beth betide betted bettong bettor bevel bevy biased bichloride bicker bidden bide bidet bier bight bike bikers bikini bile bilestone bilk billet billy bindable binder bine binger bingle binned binning biologist bipartizan birch birder birl birling birr bise bister bitch bite biting bitter bize blab blacken blacking bladder bladed blae blain blame blanc blanch bland blare blaring blase blast blasting blat blate blazing bleach bleached bleak blear bleat bleb bled bleeding bleep blench blend blende blender blending bless blest bleu blight blighter blinded blinding bling blini blink blinker blinking blinks bliny blip bloat blob blocker blocky blog bloke blond bloody bloom blot blotter blow blower blowing blowy blub bluer blues blur blurt blush boar boarder boast boasting bobby bock bode bodge bodied boding bodyguard bogus bogy boil boiler bola bole boll bolo bolt bolus bombination bonce bone boned bones boney bong bonk bony boob bookend booker bookie boom booming boon boor boot booted booth boozing bopping boraces borage bordered bored borer boring boron bosc bosh bosk bossy bota botch bother bottler bough boulder bouncy bounden bounder bourn bourne bouse bout bovid bowed bower bowing bowlder boxed boxer boxers boxing boxy brace braced bracer bracing bracken bract brad brae brag braid braided braiding brail brainy braise braised braising brakes braky bran branched branching branchy brandy brant brants brash brat brave braw brawn bray braze bread bream breath breathed breather bred breech breeched breeches breed breeze brent brew briber bride bridle brier brig brill brim brimming brinded brine brink briny brisk brit broach broached broaden brocket broider broiled broken brome brood brooder brook broom broth brow browning browse bruin bruit brunch brunt brush brushed brut buck buckle buckler buckleya budding budge buffer bugger bulb bulky bull bullion bully bummed bummer bump bumph bumpier bumpy buna bunce bunchy bunco bung bungle bungled bungler bunion bunk buns bunt bunting buoy bureaucrat bureaux burg burgeon burger burin burked burl burled burnish burnished burnt burp burping burr burred burrier burring burrow bury burying busby bush bushed bushiest bushing bushy busied busk buss busses bust bustiest busty busyness butch butt butter buttery buttony byre byroad cabal caber cadenced cadency cadge cadre caesarean cafe cage cager cake calced calean calender calf calibrated calibre caliper calk calla callback calli callow callus calm calming calve calves calving calx calyculate camber camel cameo camerae camo camp camper cancelled cancelling candida candied candle candour cane canid caning canker cannabin canned canning cannon canoe cant canter cantle canton cantor canvas canvasser canyon capably cape caper capitalisation capo capon capping caption capturer carack caraway carbine carboy cardoon careen caret carfare caries carina cark carnal caroling carp carpel carper carping carpus carrel cart carte carter carting carton carved carven carver carving cased casement caseworm casing cask casket caste caster castle castling casual casually catcher catching catchy categorial categorise categorised categorize cater cation catling cattie catting cattleman caudal caul causa cave cavil cayuse cede ceding cellar cello cense censer censor cent cental centas centaury centered centering centner centra centre centrism cerate ceratin cere cero certificated cervices cesarian chad challenger chamfer champaign chanal chancel chancre chancy changeable changeling changer channelled channelling chant chanted chanter chanting chap chapiter chapped char characterisation characterise chard charier charily charitably charm charman charmed charmer charming charnel charr charred charring chary chase chased chatter chaw cheapen cheat cheater checker checkup cheek cheep chef chelated chert chewy chic chick chid chidden chide chiding chile chili chill chilly chime chimp chin chine chink chino chipping chips chirp chit chlorite chock choir choke chon chooser choosey choosy chop chopper chopping chore chough chouse chow chub chuck churl churr chyle cider cilia cinder circlet cither citrate citric citrous cive civics civies clack clade clam clamant clamber clammed clamming clams clan clanging clank clanker clap clapped clarify claro clary clash clashing clasp classifier classy clast clastic clatter clausal claw clay cleaners cleanly cleanser cleansing cleat cleats cleave cleaver cleft cleg clement clever clew clews cliched click climb clime clinid clink clinking clip clipped clit clitic clitter cloak cloaked clocking clod clog clogged clogging clon clone clonic cloning clop closet clot clothe clothed cloud clove clover clown cloying cloze cluck clucking clue clump clunch coach coaching coact coaming coapt coarse coat coating coax cobia cocain cock cocker cockup coco coda codded codding coddler coder codification codify codling coffer cogged cogging cognation cognisable coil coiling coin coiner coke cola cole collage collapse collard collateralize collectable collector collet collider collie collied collude collusion colon colones colonise colors colour colt coma comae comal comb combing combust comely comer comet cometic comfit comforts commandery commando commend commie commination commix commons commune communicatory communisation communization commuter comose comp compander comparably compart compere competitory compiler complainer complaisant complexify complexion compliancy complicate complication complimentary complin comport composer compost compote compromiser conceit concerted concerti concerto concurrency concussion conditioner condom condor conduce conductor cone coney confect confection conferrer confess confession confide confiture conformation congeal congealed congealment conger congest congo conical conifer conk conker conn connecter conservative conservatory consigner consistence constituent constrict constricted constriction constrictive consul consumable contaminated contend contender contented contestee contester continency continent contingence continua continuo conto contraindicate contraption contrasty contributory controller convect convection convector convene convener conveniences convent convergency converter conveyancer conveyer cony cooked cooking cooky cool coolie coon coop cooperate coot cootie copal cope copier coping copped copping copra copular copulation coral cord corded cords corer cork corked corker corking corm cornea corned cornel cornet cornier cornu corny coroner corp corpse correlate correspond cosh cosily coss costa costal cosy cotan cote cotenant cottager couch coulter counselling counsellor counterman counterpart courser courting couth cove coven coverall covet coveted covey coward cower cowl cowling cows coyly cozy cracked cracking craft crafter crake cramp cran cranch crank crap crapped craps crasher crashing crass crate crater crave craw craze creak creaking cream creamer crease creatin creatine cred credentialled creditably credo creed creel creep cremains cremate cremation crenate crenated crenation crept cress crest crested crick cried crier criminalize crimp cringe cringing crit criterial criticise crock crocked crone crook cropped cropping crore crosse crossed crosstalk croup crow crowing crown crowned crud cruet crump crural cruse crush crusher crust crusted crying crypt cube cubit cuke cull culpably cult culti cultivated cultured cumber cunning cunt cupped cupper curability curb curbing curd curdle curet curie curl curled curling currant curricular curried currier curry curse cursed curt curtain curtained curtal curved curvet curvey curving curvy cuss cutback cutch cute cuter cutes cutis cutlet cuttle cxxv cyan cyclist cyder cyme cyst czar dace dacha dada dado daft dagger dago dais daisy dale dallied dally dame damp damper dancer dander dandle dank dare daring dark darn darned darning dart darter darts dash dashing dative daunt davit dawn daze dazed deacon deadliness deaf dealignment dealt dean dear dearest dearly dearth debase debased debasing debater debile debitor debut decadent decaf decal decantation decayed decease deceiver decennia decent decently deck deckle declamation declamatory declarer declassify decode decoding decompose deconstruct deconstruction decoy decreed decry dedicate deduce deducible deeds deem deep deepen defat defaulter defecation defence defender defied defile defiled deflated deflect deflection deform deft defuse defusing defy degrader degrease degressive deice deign deist deject dejected dejection delayer delf delineate deliverer dell demanding demeanour demist demo demote denier denominate denote dent dented denture departer dependance dependant dependency deplete deportment depose depositary depositor depot depravation deprave depraved deprecation depths depute deputise derail derate deride derision derivation deriving derris descant descend descried deserve deserved deserving designer desire despatch despise despond despondent destain destitution destress destroyer detailing detent detergence determiner deterring detest detested detonate detrain devaluate devaluation devise devising devisor devoice devoted devotee devotion dewy dexter dhal dhole dhow dial dialyses diam diaper diary dibs dice dick dicker dictated diction didder diddle dieter dietician differentia differentiae digger digitisation digram digs dike dilate dilator dill diluted dimer dimple dine diner ding dingle dink dinned dinning dint diplomat diplomate dipped dipping dire dirt dirtied disa disallow disassemble disburser discant discase discounter discoverer discreet discriminator discus discussion diseased disfunction dish dished disk dislike disliked dislocate dismount disparager dispatcher dispersed disprover diss dissolve dissolver distract distributer disturber disuse disused dita dither diva dive diver divergency divers diverse divert diverting divider divine diving divorced divorcee divulge doable dobra docile dock docker doctorial dodger dodging dodgy doer doff doge dogged dogging doily doings dole doll dolor dome dominated dominating domination dominee donee dong doob doom dope doped dopy dork dorm dormer dory dosed doss dotage dote doting dottle doubler doublet doubly dour doura dourly douse dousing dove dower dowered downer downwards downy dowse dowsing doxing doze dozen drab draff draftee draftier drafty drag drained draining drake dram drank drawl dray dread dreadlock dreamed dreamier dreamt dreamy drear dreg dregs dressed dressing dressy drey dried drier driest drifter drifting drily drip dripped dripping drivel droll drome droop drooping dropper droppings dropsy dross drought drover drown drowsing drub drum drunk duad duality ducal duce dude duds duel duelist duelling duet duffer duke dull dully dump dumper dumpling dumps dune dung dunk dunner dunning dupe duple durables dural durative dusk dust dusty dwell dyad dyed dyer dying dynamics dyne eager eaglet eagre eared earl earner earring eased easel easing eaten eater eating eats eaves echt eclat economics edental edger edgy edit educe eery effecter egality egis eider eighter eject ejection ejective ejector elaborated elan eland elastin elate elated elater elating elation elder electron electronics elevate elide elver embassador ember embitter emend emended emergence emery emigrant emigration emit emitted emote emotion emotive emphases emphasise empire empower empress enamine enate enation enclave enclose encyclopaedia encyclopedic endeavour endorser endowment endue enduring energise energizer enhancer enlarger enmity enquire enquiry enrage enraged enragement enrol enrolment ensue ensuing entail entera enterpriser entice entitle entourage entrails entranced enumerator envelop envoy epee epha ephemera ephemerae epidemiologist epidermic episome epos equably equid eraser erect erecting erection erica eros erose erst escapee especial especially esports espousal espouse ester esthetic estivate etamine etch eternal ethane ethanol ether ethic ethnical ethnically euro eversion evert evocation evoke evolution evolve ewer exacta exacting exalt examinee excel excelled excerpt excerption exchanger excite excited excuser exemplar exerciser exert exhort exorcise expander expanse expansive expedience expendable expender expending experient expiation explode exploiter explorer exporter exsert extant extendible extensile extinguisher extort extrema eyas eyed eyra fable fabled facer facet facia faciae facile facilitatory faction factorise factually fade faeces fagged fagging fain faint fairway fairy faker fakir faller fallow falsie falsify falter faltering fame famed fancy fandom fanged fanned fantasm fantast faqir farce farmhand farness faro farrier farrow farrowing fart farting fasces fasten fasting fate fated fatness fatter fattest fatting fauces fauld favored favour favourably faze fazed feasibly feast feat feather featured fecal feces feckless federalisation federalise federalist federalize feeder feeling fella feller fellow felly felon felt fencelike fencer fend feral feria ferial fertiliser fertilize fescue fess festal fester festination fete fetter fettle feud fever fevered fiance fiat fiber fibre fice fiddle fielding fiend fife fighter figurer fila filar filet fille filler fillet filly film filmed fils filth finable finale finalize finder fineable finer fingerpaint finial finis finisher fink finned finning firth fisc fisher fisherman fishes fishy fission fist fitch fitter fiver fives fixer fixings flab flack flail flair flak flake flame flaming flan flank flap flapped flare flash flats flatter flavorer flavour flavouring flaw flawed flax flay flea flection fled fledge fledged fleer flesh flew flews flex flexibly flexile flier flies flighty fling flipper flit flitter flitting floaty floc flock floe flog flogged flogging flop flopped floss flounder flour flout flower flowered flowering flub flue fluke flump fluor foal foam foaming focal focalization focussed foetal foetus fogged fogging fohn foil foiled foiling fold folder folding folk follback follower folly foment fond font fool fooling footer footfall footling footwall fora forager foraging foram foray forbad forceps ford fording fore forearm forecaster forego foregone foremast forensics forepaw forge forged forger forget forgive forgiver forked forking formol formulae formulate forrard forte fought foul foully founding fount foxy fracking fractious frail fraise framed framer frank franking frap frat fray freak freeing freelancer freer freest freezer frequence fress fret friction fridge fried frier fries frieze fright frightful frill frilled fringed fringy frisk friskier frisking frisky frog frond frost frostier froth froward frown froze fruity frump frying fucus fudge fuelled fuelling fugly fulfil fullback funday fundi fundraise fundus funereal funfair funk funnel furbish furl furled fursuit fury fuse fused futility gable gadded gadding gage gagged gaily gainer gait gale gall galled galley galling gallon gallop gallous gallows gallus galvanize galvanizer gamble gamekeeper gamey gamin gamine gamp gamy gander ganger gank gaol gape gaping gapped gapping garage gardening garget garter gash gasket gasolene gasp gassed gasses gassing gatherer gaunt gavel gawp gaze gean gear geared gearing geek geld gelling gelt gene genera generalcy generalise generalised genetics genial genomics gens gent gentry genu geographics germinal germinate germination germy gestate geta ghat ghost gibe gild gill gilled gilt gimmick ginning gipped gipping gird girt girth gist giver glace glad gladder glade gland glans glary glassed glassy glaze glean gleaner glee gleet glia glider gliding glisten glitter gloat gloss glow glower glowering glowing glue glug gnomic goad goaded goading goat gobs goer goffer goggle goner gong goody goof googly gook goon goop goose goral gore gorier gorse gout gown gowned grab gradable gradate gradation graded grader graft grafting grail graining grainy gram grama gramma gramme gramps gran grandee grange granger granter grape grapy grass grate grater gratification gratified gratify gratifying grating grave gravel gravy grazed greaser greed greens greet greeter grenade grey grief grill grilled grilling grim grime grin grind gripe gript grison grit grits groan groat grocer grog grogram groin grok groom grooming groping grosz grot grounder groundling grouper grout grove growl growler growling gruel grump grunt guama guan guar guardrail guesser guild guilder guilders guile guise gulf gull gully gummed gunk gunlock gunnel gunning gush gushing gust guts gynaecology habitant hacek hacker hadj haem haft haick haik hair haired hairline hairy hake halal hale haler halfways hallot hallow hallowed halm halo haloes halter halve hame hammed hamming hamper handler handless handline handy hang hanger hanging hank harasser harden hardier hardiest hardy hare harem hark harmonisation harmonised harmonize harmonizer harp harper harried harrier harrow harrowing harry harsh hart hashtag hasp haste hatch hatched hatchel hatchet hatching hate hated hater hatter hatting haul haunch haunt haunting haven hawk haying haze header headier headiness headlike headliner headlock heady heal healed healer heap heaps hearable hearer hearse hearth hearts hearty heated heath heather heaven heaver heaves heaving hector hedger heed heedful heedless heel heft heifer heir hell heller helm helper helve hematic heme hemp hence herb herbal herd herder hereof heresy hereto hereupon herewith herm hermit hero heroin herring hesitater hewer hexad hick hierarch hike hiker hiking hill hilly hilt hind hint hipped hirer hiss hissing historied hitch hither hitter hive hives hoar hoard hoarder hoarding hoax hobbyist hock hogan hogg hogged hogging hoist hokey hole holey holier holler hollow holly holy homebody homer homey hominal homing homo homy hone honkey honky honoree honour honoured honouring honours hooey hoof hook hooked hooking hooks hookup hoop hoops hoot hope hopeless hopelessness hoper hopped hopper horn horse horst hose hospitalisation hospitalize hostel hound houri hove hovel hover howl hoya hubby huck huddle hulk hull humane humin hummed hummer hump hunch hung hunk hunter hurdler hurl hurting hurtle hush hushed hushing hydrofluorocarbon hydrogel hygienist hype hypo hypotheses hypothesise hypothesize icon ideal identifiably ides idler idly ignite ilia illegibly imagines imago imagoes imbed imbedded imitation immanence immanent imminency immobilize immortal immunisation immunize immunized immure immutably impairer impalement impart impatient impedimenta impending impermissibly implausibly importee impossibly imposter impracticably improver improvise impunity impure imputable incapacitate inceptive incertain incest inch incitation incite inclement incompetence incontinency incudes incumbent incumbrance incur incurved incus indeed indefinity indent indention independency indexer indicatory indiction indigen indigene indite individualised individualize indorse indorsement inducer induct indue industrialised industrialize inept inertial inevitable infectious infernal infernally infest infirm inflection info informer ingest inhabitant inhale inhaler inherence inhibit inhumane inion inkle inky inlaid innate inner inning innocency innocense inquirer insect insert inset insetting inshore insides insolation insolent inst instal instalment instancy instill instillation instilling instillment institutionalise institutionalized instructor insulate insure integrator intend intensify intension intensional interjection interlace interleave interlocutor interne internee interoception interred interrupter inti intimae intimidated intrenchment intro inunction inure inured invent invention inventive inventor invert inverted invisibly invitee inward ionate iota irate irides iris iritic irretrievably irreversibly irrevocably irrevokable irritate irritated irritation isaw isle isolate itch itemise jacks jactation jade jaded jagged jailed jakes jampan jape jarred jarring jaunt jawan jean jeans jeep jeer jell jeopardise jest jesting jetting jigged jigger jillion jingle jinks jinn jinx jird jitter jive jock jogged jogging joiner jointed joist jook jorum joss joust judgement judo jugged jugging juke jumper jumping jumpy junction junky jural justifiably justifier jute jutting kail kale kbit keel keen kelp kempt kepi kettle khan khat kicker kicking kidding kike killer kiln kilo kilt kilter kina kinda kine king kink kino kipped kipping kirk kiss kissing kite kith klick knack knap knee knight knit knob knocker knot koan kook kookie kraft krill krone kweek laager labelled labelling labour lace laced lacer lacing lackey lacy lade lading lady lager lagged lagger lagging laic lain lair laird lake lally lamb lame lameness lamp lance lancer landed lander lank lapel lapful lapped lapping larch lard larder largess largo larid lark larn laser lash lashing lass latch latchet latent lateral latex lath lathe lather lati latke lats latte latten latu laud lauder laughter launce launcher lave laver lawn laxation layout laze lazy leaching leaded leaden leaf leafage leafed leafing league leaker leaky leal lean leaner leaning leant leap leaper leaping leapt learner learnt leash leather leaved leaven leaver lech lector lede ledge leech leek leer lees lefty legate leger legged legging legion lend lens lense lento leper lesion lessee lessen letch leva levant levee leverage levis lewd lexis libel liberal lice licence licenced licenser licit lick licked licking lief lifelike lifer lifter lighted lighten lightening lighting lightly ligne liii likable liked liken liking lilt lilting limber limbi limbo limbus limen limey limiter limn limo limp limply linage lineage lineal lineally lined linen liner ling linger lining lino lint lion lipped liquidate lira lire lisp lister lite liter literary litoral litre littler litu livable livedo liveliest livelong lively liven liveness liver livid loach loader loading loaf loam loath loaves lobate lobated lobbied lobbing lobbyism lobe locale localisation locater loch loci locket locking locknut locus locution lode lodger lodgings loess loft loge logger logia logic logion logistic logo logy lohan loin loins loll loment lone loner longing lookdown looker lookout loom loon looper looping loopy looted looter looting lope lopper lopping lord lore loser losings lossy lota loth loti lotion lotting lotus lounger lour louse lout love loved lovely lover loving lowan lowbred lowly lowset loyal loyally lube luck lues luge lugged lugging lull lumber lumbering lumper lumpy lunching lung lunger lurch lure lures lush lust lute luting luxe lvii lviii lxii lxiii lxiv lxvi lxvii lxviii lxxi lxxii lxxiv lxxv lxxvi lxxvii lxxxi lynch lyses mace macer mack madder magi magnetics magnifico maid mailer maim maimed maintainer makeover mako male maleo malign malignment mallet mallow malt mamo mandatary mandator mane mange manger mangy manic manifestation manky manly manned manners manor manul manus mapper mara marc marcel marcher marching mare marge marihuana marina mariner marines marker marketer marl marlin marline marly marred married marring marrow marry marsh marshall mart martially martin maser mash masher masker masking massage masse masses massive massively mast masted mastery matcher matchet mate mated mater materiel maternally mates maths mating matman matric matt matte matted mature maul maunder mavin maximize mayday mayo maze mazer mazy mead meager mealtime mealy meany measurer meaty mechanise mechanist medal meddle medial medially mediant medic medicate medico medina meditation meed meek meekly meeter meld meliorate melt melter melting meme menage mend mender mending menial mensal menses mensh mensurable mention mercer merchandiser merl merle merman mesa mess messuage mete meteor meth methadon methanal methylene metic metical metier metre mettle mewl mews mice midden middy midi midway mien mighty migrate migrator mike milage mild mile miler militarise milk milled milline millionaire millstone milo milt mime mina minae mince mincing minder mined miner minge mingle mini minimise minimize minimus minium mink mint mintage minter minuet minutia minx mioses mire mired mirth miry misapply miscount misdemeanour misled miso misplace misplaced misplacement misplay misreading missile missis misspelt misstate missus missy mist mistral mistress mistrust mite miter mitigable mitigated mixer mixing moan moat mocker modal modeler modelled modelling modem moderate modernisation modernise modernised modesty mods moil moire moist moistly moke mola molal molality molar molded molder moldier molding moldy mole molest moll molt momenta momot monal monger monitory monk monkey monopolise mons monte mood moon moor moose mope moped mopes mopped mopping morale morality morally morals moray morbid morel mores morion morn morrow mortal mortgaged mortgagee mortgager mosey mosh mossy mote motel moth mothier motile motility motional motivate mottle moue mould moult moulting mound mounter mourning mouse movie mower mown msec muck muddle mufti mulch mule mull mullion multiplex multiplier multiply mummer mumps munch mung mural murine murk muse muser mush musing musk muss muster musth musty mutiny mutt mutter mutton myth nacre nagged nagi nail naive namer nance nanny nape napped napping narcotic nard nares naris nark nary nasion natal natality nates nationalize natter naturalisation naturalised naturalize naught nave navel neap neat neaten neatly necessitate neckless needer needled neem neglecter negociate negress neigh neighbour neighbourhood neighbouring neon nerd nerve nerves nervus ness nest nether nett nettle nettled neve newsy newt nice nicety nick nicker nictate niece nifty nigger nigh nigher nighest niner nipped nipping niter nitrite nobility nock noes nogging noisy nonce noncurrent nones nonmember nonpartizan nonresident nook nookie noona noose norm normalcy normality northeaster norther northwester nose nosed nosh notable notarize notate notation noted nothings noticer notion nought noun nova novate novice nowise nuclei nude nudge nuke numerate numeration nursed nurser nursling nutlet nuts nutting oaken oases oasis oast oaten obit obligati obligato obliger obstetrician occident occidental occupier ocher odium odonate odor offence offender offerer ogive ogress oiled oiler oilseed oily oink okey olden oleo omen omentum oncoming onion onside ontology onus onwards opal opener opposer optimise opus orad orange orate orderer ordnance organa organisational organise organised organiser organs orgy originate orison ormer orogeny orthodontia orthodontics otter ounce oust ouster outdoor outdoorsy outfight outing outrage outran outrank outre outride outsider outsize outweigh ovary ovation oven overage overaged overcall overcame overcomer overdrew overhear overheard overheat overlay overleap overlip overran overreact overripe overrode oversea overseen overseer oversew overside overt overtire overture ovoid oxen oxime ozone paca pacer pacing packaged packet packing pact padded padder padding paediatric paediatrics pager paging pail pained painful pains painted painter painting paise palace palate pale palimony paling pall palled pallet palling pally palter paltering pamper pane panned panning pant pants panty paperer papery para parable paramedic parch pardner pare parer parget pargeting paries paring parish parka parked parkway parky parolee parr parried parry parsec parser parson parted partible particularised particularize parting partizan parve parvis passe passee passel passer pasta paste pasted paster pastern pasty patched patching patchy pate patency pater paternal patrial patrology patron patten patter patting patty paunch pauper pave paving pavis pawer pawn payables payoff peach peag peaky peal pealing pean pear pearlier pearliest pearly pease peat peavy peck pecker pecs peculation pedestrian pediatrician peeing peek peel peen peep pelf pelt pelter penal penalise penally pence penial penning pent peopled peoples perceive perceiver percept perfluorocarbon peri peripteral perjure perk perm permanency permissibly persistency persona personae personalised personalize personalty perspective pert pertain pertly perv pervade perve pervious peso pester pesto petal petitio petrol petter petting pewter phage phon phoner phoney phonograph phony phot photographer photography photon phrasing physa pica picker picket pickings pickled picky picot pictured piddle pied pier pierce pigged pike pile piles piling pill pillage pillion pilous pilus pimp pimple pimply pine pining pinion pinite pink pinner pinning pint pinto piper piperine pipet piping pipped pipping piss pissed pissing pistil piston pita pitch pith pitman pitting pity pivot placer placid plage plaice plaid plaint plait planer plank planking planner planted planting plash plastic plat platen plater plating platitude platter platy playable playday playoff plea pleach pleader pleased pleaser pleasing pleat pleating pled pledgee pledger plessor pliability pliable pliant plied plight ploce plot plotted plow plowed plower plowing ploy plugger plum plump plumping plush plyer plyers pock pocked podium poet pointel pointer poise poised poison poisoner poke poker poking polar polarize polder pole poler polite politician politick politico polity pollster pollute polo pome pomp ponce pond ponder pone pong pons pooch pood poof pooler poon poop poove poplar popping populate porc porch pore porker porno porta portage portly poser posh posit positioner posse possibly poster postponer postpose posturer posy potage potation potence potent pother pothole potholed potholer potion potman pottage potted potter pottery potting pottle pouch pouched pound pounder pounding pour pout pouter poutine powdered powdery practicably practise practised praise praising prank prat prate prater prawn pray prayer preaching preachy precede precedency precess precession preciously precis precognition precursory predatory predetermination predetermined predication predicative predictably preen prefatory preform prelate prelature prelude premise premiss prep prepay prepose preposition presentable presenter presentiment preserver preset pretence pretense pretorial preview previse prevision prexy prey pricey prick pricker pricking pricy pride pried prig prim primal primate primed primer primi priming primming primo primp prince principled prink prion prioritise priory prise privates privatisation privatise privier probably probe procession processional procurer procuress prod prof profess professed professing professor profitably prognoses programing programme programmer programmes projecting projector prole prolong prolonge prom promisee promiser promposal prompter prone prong pronged prop propel propeller propertied proposer propped propping props prorate proscribe proscribed proscription prose prospectus prosper prosy protester protist proto provability provably prow prowess prox prude prying ptoses pubic puce puck pucker pudge puffer puke pula pule puli pulp pulsing puma punch pung punic punk punning punt punting pupping puree purely purge purity purl purr purse pursuer purvey pusher pushy puss putoff putt putz pyre quack quad qualifier quantify quarantine quarantined quartern quartet quasi quat queen querier quern quest quicky quilt quilting quin quint quip quipped quirk quirt quite quiz quoit quoits quote quoter rabidly rabies racer rachet rack racker racket racking racy radial radially radii radium radix raft rafter rafts rage ragged ragi raging raid raiding railing rails rain raining raiser raisin raita raja rake rale rallied rally rambling rami ramie ramification ramified ramify ramus rand randomised randomize ranee rang rangeland rangier ranging rangy rani ranker rankle ransom rant ranter ranting rapacity rape raped raper rapped rapping rapt rapture rarefy rarified rarify raring rarity rase rash rasher rasp raster ratable ratan ratch ratel ratifier ration rationality ratted ratter ratting rattle raunch rave ravel raveling raver raving raze razed razing react reaction reactivate readably reader readership readying reagin realine realisation realise realised realm realtor realty ream reamer reap rear rearing reasoner reata reave rebato rebel rebus rebutter recalculate recant receding receivables reception receptive recission recite reciter recline reclining recluse recoding recognise recognised reconciler recondition reconstitute recorder recoverer recruiter rectal rector redder rede redeemer redefine redetermine redly redness redox redstart redtail reducer reductio reedy reef reefer reefy reek reeking reel reelect refection referee referent referential refilling refiner refit refitted reflate reflation reflection reformer reformulate refractile reft refutal refuter regaining regal regale regally regent regest regiment regnant regress regur reheat reign rein reintroduce reis rejoicing relace relapse relata relaxedness relaxer relaxin relegate relegating relegation relent relevancy reliever relievo reline relive reliving remake remark remind remise remiss remitting remold remonstrate remonstration remotion remount remover rename rend rending renegotiate renovate rente renter renting reorganisation reorganised reorganize repand reparable reparation repeater repelled repelling repent repine replay repletion replied reposit repositing repository repost repot repotted repotting repp repress repressed repression repressive reprieve reproducer reproducibly reputation repute requite rescale rescued rescuer reseal reseat resect resection reseed resent resentment resew resh resid residua resile resin resist resister resize resole resorb respecter respire responder responsibly rester restorer restrainer resubmit retailing retaken retard retch rete retie retold retort retrain retrial retried retriever retted retting revaluation revel reveller revelling revenge revenuer revere revered reverence reverie revers reversibly revert revertible reverting revery revet revetting revile revisal reviser revitalised revitalize reviving revokable revolting revolution revolve revolved revolver revved rewire reword rewording rewriter rewrote rhea rial riant riata rice ricer riches ricin rick rickets ridden ridding riddle rider ridge ridged ridgeling rife riffle rifled rifler rift rigger rigour rile riled rill rima rime rimed riming rimming rind ring ringed ringer ringing rings rink rinse rinsing riot ripe ripen ripped ripping riser risibility risible rite rive riven rivet riyal roach roam roan roar roast roaster robe roble rock rocker rockers rocket rode rogation roil roiled roiling roister roller roman romp rondo rood roofing roofy rook rookie roomy roost rooster rootage rooted rooter rooting roots rope roper ropy rosier rosy rota rotary rote rotl rotor rotted rotter rotting rotund rouble roue rouge rouged roundel rounder rouse rousing rout router rove rover roving rower rowing royally rube ruble ruck ruction rude rugged ruining ruler ruly rummer rump runaway runch rundle rune runnel runt ruse rushed rushing rushy rusk rust rusted rusting ruth ruthful ruthfulness rutting saber sable sack sacked sacking sadden sadder safeguard sage sagely sagged sago sailing saint sake sallet sallow sally salp salt salter salve salving samba samosa sampler sand sander sandy sane sanely sank sapid sapling sapped sapping sard sarong sash sass sassing sate satisfier satisfise saver savin savor savoring sawm sawn sawyer scab scad scads scag scald scaler scaley scalp scaly scam scamp scanned scant scape scar scare scared scat scenario scend scent sceptical scepticism scheduler schemer schoolteacher schorl scoke scold scone scoot scorer scorn scorned scorner scoured scouring scouse scow screak scream scree screed screener screw scrubber scuffer scum scummed scunner scut scute sealer seamed seamy sear searcher seared searing seasonable seasonableness seasonably seasoned seasoning seated seawards seax secession secondi secondo secrete secretory sect securer sedate sedge sedition seduce seduction seedbed seeder seedless seedy seel seem seeming seep seeping seer segregate seid seine seith seizer selves semen sendee sene sens sensate sensed sensing sensitise sensitize sente senti sentience sentient sentry sepal separably sept sequencer sequester sera serail sere serf serge serger serialisation serialise serjeant serous serval server servicer servile servo sess seta sett settee setter settler settlings sevens severalty sewed sewing sewn sexed sexist sexploitation sext sexting sexy shack shad shade shaded shades shading shaft shag shah shake shaking shallon shallot shallu shame shamed shaper shaping shard sharer shark sharp sharper sharpy shart shat shattered shave shaved shaving shawl shawm shay sheaf shear sheared shearing shears sheen sheep shelfy sheller shelling shelver sherd shew shewn shied shielder shifter shifty shill shim shin shine shingle shingles shipment shipped shipper shire shirt shirting shirty shit shite shitted shitting shiv shoat shock shocked shocking shod shoe shoed shoes shogun shone shoo shook shooter shopped shoring shorn shortener shorts shote shout shouter shouting shove shover showery showier showy shrank shred shriek shrieking shrift shrike shrine shuck shun shunt sial sicked sicken sicking sidewalk siding sidle sift sifter sifting sigh sight sighting sightly sights signer signet signore sild silenced silencer silene silents silicone silk sill silt silty simile simmer simper simplex simulated sine sing singe singing singlet singly sinkable sinker sinking sinned sinner sinning sinter sinus sipped sipping sire sise siss sitar sitter situate sizing sizz skate skating skep skewer skid skier skillet skilly skim skimp skin skink skipper skirl skit skreak skull slab slack slacker slacking slacks slag slagged slagging slain slake slaked slam slanguage slant slap slat slater slatey slating slaty slaughterer slave slaw slay slayer slaying sled sledge sleek sleeping sleepy sleet slender slew sliced slicer slicing slick slicked slicker slid slider slight slime slimy sling slink slipped slipping slit slitting slob sloe slog slogged slogging sloop slop slope sloped slopped slopping slops slosh slot sloth slowest slub slue slug slugged slugging sluice slum slummed slump slung slur slush slut smack smacking smarm smarta smarting smash smatter smear smell smelling smelter smit smite smithy smock smocking smoked smoker smoky smooch smooching smoothy smote smother smuggest smuggler smut smutting snack snag snail snake snare sneak sneaker sneaking sneering snick snicker snide snip snipped snipping snips snit snitch snood snoot snore snoring snort snorter snorting snot snow snub snuck snuffer snuffers snuggest snuggling soaked soap soar soaring socialise socialism sock socket socle sodality sodden sofa soft soften soil soja solan solder soldiery soled soles soli solid solo solon solved solver soma soman sometime sonar sone song soot sooth soothing sopped sopping sops sorb sore sorely sorgo sori sorrow sorrower sorrowing sorter sorus sough sounder sounding sour soured sourly souse sousing southeaster souther southwester sower sown soya spaced spacey spacial spacing spacy spade spall span spanner spanning spar sparer sparge spark sparling sparring sparse spasm spat spate spattered spay spayed spaying spaz spear spec specialisation specialise specialised specialism speciality specialize specializer specie specifier specimen speck specs specular sped speedy speller spelling spelt spelter spender spewer sphere spic spick spicy spied spiel spik spiked spiky spile spilt spine spire spirt spit spite spitting splash splat splay splice splint spoilation spool spoon spoor spore sporting sporty spout sprang sprig springy sprint sprinter sprit sprung spud spue spun spurge spurn spurt spying squab squally squared squash squashed squat squaw squeezer squid squire stab stabile stabilisation stabilise stabilising stabilized stabilizer stablemate stably stacker stacks stacte stag staged stager stagey staggerer staggers stagier stagy staid stained stair stakeholder stakes stalemated stalker stalling stampede stamper standardise standardised standardizer stank stapes staple starch starches stare starets staring stark starkers starling starred starring starter startled startling startsy starve starving stash stater statin statue stature stave stayer stead steak steal stealing steam steamy steed steely steep steer stele stent steppe stepper sterilisation stet stetting stew steward stick sticker sticking stiff stile stilly stilt stimulate stimulated stimulating stimulation sting stink stir stitch stitched stitching stoat stob stocker stocky stoep stogy stoke stole stolon stomp stone stoned stoner stoning stony stool stoop stooped stooping stopper storey storied stork stormy stoup stove stow stowage stowing straggling strain strainer straining strake strand stranger strap strategics stratus stray strayer straying streaky streamline streamliner strengthener strep stretchy strew striae stricture stride strife striker string stringer strip stripe stripes striping stripy strive striving stroke stroking strop stropped stropping strung stud studded studding stuff stuffed stuffer stuffing stumpy stun stung stunk sturdy sturgeon style styler stylet suability suave subdue subduer sublet submerge submersed subrogate subside subsidise subsidised subsidize subsidizer substantiate substantival subtly subtracter succeeder succuss succussion suck sucker sucre suction suds suede suer suet suety sufferer suggester suitably suiting sulk sully summarise summerize summery summit summons sumo sump sundae sunder sundry sung sunk sunless sunning sunray superb supper supple suppliant supporter suppresser supremo sura surd surf surfer surjection surly surprised surpriser surrenderer surrey surroundings surtitle surveyor suspender sustainer suture swab swad swag swage swagger swaggering swale swallow swam swamp swan sward swart swash swat swatch sweat sweating sweats sweet swell swelling swelter sweltering swerve swerving swift swig swill swilling swim swinge swingy swipe swish switcher swole swoon swop swopped swopping swops sword swore swot swum synset syntheses synthesise synthesist systematics tabes tablet tabor tach tack tacker tacking tact tactual tactually tael tagger tailed tailing tails taka taker takin tala talc talcked talcking tale tali talker talky tallied tallow talus tamable tame tamed tamely tamer tamp tanager tang tangibly tanka tanned tanner tapa taped taper tapered taping tapped tapper tapping taps tare tarn taro tarp tarred tarried tarring tarry tart tartly tasse tasset taster tasting tasty tater tatter tattle taunt taupe taxa taxer taxi taxies taxis taxying teachable teak teal tear tearing tears tease teased teasing teat tech tedium teem teeming teenage teenaged teensy teeny teethe tegular telephoner telephony telex teller telly temper tempi template tempo tempt tempter tenable tench tending tenet tenner tense tension tensor tenter tenting tenured teras teres tern terror terrorise testa testate testee tester testes testis testy teth texting thane thank thanks thaw theater thebe theme therapeutics therein thereinafter thereon therm thermel thermostat theses thick thicken thicket thief thigh thirsty thole thong thorough thought thread threads threw thrifty thrip thrips throat throe throw thrust thud thug thump thunk tick ticker ticking tickling tiddler tide tidy tiger tights tike tile tiled tiler tiling till tilled tiller tilling tilted tilter timbre timer timid tinder tine tined ting tingle tink tinner tinning tinny tint tinter tipi tipper tippet tipsy tipu tirade tire tired tireless tiring tissue titer tithe tither titrate titre titter tittle toad toady toast toddle toddy tody toed toff togged togging togs toil toiler toiling toke token tole toller tolu tomb tome tomentum tomograph tonal tonality tone toned tongs tonic tonus toon toot tope toper topi topic topical topically topographical topography topos topped topping torch tore tori torn torsi torsk tort tortured torturer tosh toss tote toter tottery toucher touchy tough toughen toughly tour tout touter tower towering towner towny toxin toying traceable tracer tracker tractable traction trad tradeoff trader trainee trainer trait traitor tram trameling tramels tramming tramp tramper trance transcribed transcriber transect transferer transferrable transferrer transferrin transform transformed translational transmitter transparence trap trash trave traveler travelling trawl trawler tray tread treason treasonable treasonably treasure treasured treater treatise treed tref trek tremble trend trendy tress trews trey triad trice trick tricker trifle trig trike trill trilled trimer trimmings trine trio tripe tripos tripped tripping trite troat troll trolling troth troubled troubler trough trove troy trucking truer truest trunks trunnel truss trusted truster trusty tryst tsar tubed tubing tuck tucket tugged tune tuner tung turban turd turf turnery turnkey turnround turnt turps tush tusk twain twat tweak twee tweep twill twin twine twinning twitch twitching tying tyke tyre tyro tzar udder ultimata umber unauthorised unawares unbacked unbanded unbiassed unblock uncertainly uncharged unclean unco uncomplete uncontrollably uncreased unction undated undecipherable undefiled underlaid underlay underlayment underling underplay underprice understandably understate undertaker underwrite underwriter undeserved undine undistinguishable undock undoer uneffective unfavourable unfavourably unfilmed unfold unforced unformed unfounded unharmed unhuman uninformed uninjured unison unite unity unlade unleaded unlearned unlicenced unlit unmapped unmarred unnumerable unorganised unplayable unproved unreadably unrefined unrelaxed unrested unroll unsaid unsated unseasonable unseasonably unsee unsent unsettle unsounded unstaged unsubstantial unsure untamed untanned untaped untapped untasted untended untie untied untilled untitled untold unuseable unvoluntary unwarmed unwaxed unwilled unwonted unwounded upend upending upped urate urbane urea urial useable usher utilisation utilise utilised utilizer vaccina vaccinee vagi vagus vain valance vale valent valet valiance valiant valse valuate valuator valuer valved vamp vamper vane vantage vapid vapidity vapidly vara variably varices vasa vase vaunt veal veer veery vegan veiling veld venae venal vend vender vending vendition vendue venerate venerating veneration venerator venial vent venter ventral venturer venturi venule verb verbified verbify verge verger verifier verily vernal versification versified versify verst verticil verve vesicle vesture vetted viable vial vibe victimisation victor victual viewer vigor vile villager vindicate vindication vindicator vine vintager viol violet viral vireo virion virtu virulency viscount vise visitor vista vitals viva vlog vocal vocalization vocation voces vogue voiced voicer voicing voidance voider voile volar vole volley volt volumed volute volution vomer vomit votary votive vouch vouchee vower vroom vulnerably vulture vying wadded wadding wade wader waders wading wads wafer waft wagged waif wail wailer wailing wain waist waiter waken wakening waker waking wale walker wallow wally wand wane wangling waning wank wanned wanner wanning wanted wanter wanting warder ware warehouser warm warmed warmer warner warp warped warping warrantee warranter warred warring warship wart warty wary wash washboard washed washing wasp waster wasting watcher watering watery wattage wattle waul waver wavering wavier waving wavy wawl waxed waxing waxy weakener weakly weal wean weaning weaponize wear wearer wearying weave weaver weaving wedding wedge wedged weeb weed weedless weeds weedy weep weeping weft weigher weighty weka weld welt wench wend wept wester westwards wetback wether wetness wetter wetting whack whaler wham whap wheat whelp whence wherefore whet whey whim whin whine whipping whir whish whit whiten whitey whiting whiz wholesaler whomp whop whopper whopping whore wick wicked wicker wicket wickup widow width wield wiener wife wifely wigged wight wilding wilful wilfully wilfulness willet wilt wilting wily wimple wince winder winding windy wine wing winger wings winier wink winker winking winnings winnow wino wintery winy wiper wired wirer wiry wise wisely wishing wisp witch witching withe wither withy witless witnesser wits witting wive wives wizen wizened woad woke woken wold wolf wolffish womb wombat wonk wont wood woods woof wool woolly wordy wore workday workings workman worktable worm worrier wort worthy wounded wounding wove woven wrack wrapper wreak wreathe wren wrest wrier wright wring wrist writhe writhen writhing wroth wrought wrung xcii xciii xciv xcvi xcvii xcviii xlii xliii xliv xlvi xlvii xlviii xvii xxiii xxix xxviii xxxii xxxiv xxxv xxxvi xxxvii yack yagi yank yapped yapping yarder yarn yarrow yaws yeah yearn yearning yeast yell yeller yelling yelp yelping yeti yielder yips yodel yodeling yogin yolk yore younker yurt zany zapped zapping zeal zest zill zillion zinc zing zipped zipping zither zona zoom zoster".split(' '));
  const ordinary=t=>variants.has(t);
  function finish(steps) {
    let item;do {item=steps.next();} while(!item.done);return item.value;
  }
  function engine(data,cards){return finish(setup(data,cards));}
/*(The MIT License)

Copyright (c) 2014 Titus Wormer <tituswormer@gmail.com>

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
'Software'), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED 'AS IS', WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
const step2list = {
  ational: 'ate',
  tional: 'tion',
  enci: 'ence',
  anci: 'ance',
  izer: 'ize',
  bli: 'ble',
  alli: 'al',
  entli: 'ent',
  eli: 'e',
  ousli: 'ous',
  ization: 'ize',
  ation: 'ate',
  ator: 'ate',
  alism: 'al',
  iveness: 'ive',
  fulness: 'ful',
  ousness: 'ous',
  aliti: 'al',
  iviti: 'ive',
  biliti: 'ble',
  logi: 'log'
}

const step3list = {
  icate: 'ic',
  ative: '',
  alize: 'al',
  iciti: 'ic',
  ical: 'ic',
  ful: '',
  ness: ''
}

const consonant = '[^aeiou]'
const vowel = '[aeiouy]'
const consonants = '(' + consonant + '[^aeiouy]*)'
const vowels = '(' + vowel + '[aeiou]*)'

const gt0 = new RegExp('^' + consonants + '?' + vowels + consonants)
const eq1 = new RegExp(
  '^' + consonants + '?' + vowels + consonants + vowels + '?$'
)
const gt1 = new RegExp('^' + consonants + '?(' + vowels + consonants + '){2,}')
const vowelInStem = new RegExp('^' + consonants + '?' + vowel)
const consonantLike = new RegExp('^' + consonants + vowel + '[^aeiouwxy]$')

const sfxLl = /ll$/
const sfxE = /^(.+?)e$/
const sfxY = /^(.+?)y$/
const sfxIon = /^(.+?(s|t))(ion)$/
const sfxEdOrIng = /^(.+?)(ed|ing)$/
const sfxAtOrBlOrIz = /(at|bl|iz)$/
const sfxEED = /^(.+?)eed$/
const sfxS = /^.+?[^s]s$/
const sfxSsesOrIes = /^.+?(ss|i)es$/
const sfxMultiConsonantLike = /([^aeiouylsz])\1$/
const step2 =
  /^(.+?)(ational|tional|enci|anci|izer|bli|alli|entli|eli|ousli|ization|ation|ator|alism|iveness|fulness|ousness|aliti|iviti|biliti|logi)$/
const step3 = /^(.+?)(icate|ative|alize|iciti|ical|ful|ness)$/
const step4 =
  /^(.+?)(al|ance|ence|er|ic|able|ible|ant|ement|ment|ent|ou|ism|ate|iti|ous|ive|ize)$/

function stemmer(value) {
  let result = String(value).toLowerCase()

  if (result.length < 3) {
    return result
  }

  let firstCharacterWasLowerCaseY = false

  if (
    result.codePointAt(0) === 121
  ) {
    firstCharacterWasLowerCaseY = true
    result = 'Y' + result.slice(1)
  }

  if (sfxSsesOrIes.test(result)) {
    result = result.slice(0, -2)
  } else if (sfxS.test(result)) {
    result = result.slice(0, -1)
  }

  let match

  if ((match = sfxEED.exec(result))) {
    if (gt0.test(match[1])) {
      result = result.slice(0, -1)
    }
  } else if ((match = sfxEdOrIng.exec(result)) && vowelInStem.test(match[1])) {
    result = match[1]

    if (sfxAtOrBlOrIz.test(result)) {
      result += 'e'
    } else if (sfxMultiConsonantLike.test(result)) {
      result = result.slice(0, -1)
    } else if (consonantLike.test(result)) {
      result += 'e'
    }
  }

  if ((match = sfxY.exec(result)) && vowelInStem.test(match[1])) {
    result = match[1] + 'i'
  }

  if ((match = step2.exec(result)) && gt0.test(match[1])) {
    result = match[1] + step2list[match[2]]
  }

  if ((match = step3.exec(result)) && gt0.test(match[1])) {
    result = match[1] + step3list[match[2]]
  }

  if ((match = step4.exec(result))) {
    if (gt1.test(match[1])) {
      result = match[1]
    }
  } else if ((match = sfxIon.exec(result)) && gt1.test(match[1])) {
    result = match[1]
  }

  if (
    (match = sfxE.exec(result)) &&
    (gt1.test(match[1]) ||
      (eq1.test(match[1]) && !consonantLike.test(match[1])))
  ) {
    result = match[1]
  }

  if (sfxLl.test(result) && gt1.test(result)) {
    result = result.slice(0, -1)
  }

  if (firstCharacterWasLowerCaseY) {
    result = 'y' + result.slice(1)
  }

  return result
}

  function* splitter(docs) {
  const ignore = new Set([...stop, ...("there here yes don doesn didn has haven couldn shouldn won isn aren wasn re ve ll thing things " +
    "just ask know remember wondering think question someone anyone something anything help find want need also about suppose still like " +
    "much without into when now must only again even says say same actually because instead one two new other any none else than").split(" ")]);
  const shortWords = new Set();
  let read=0;
  for (const d of docs) {
    if(!(++read%80))yield;
    for (const t of (d.title+' '+d.body).match(/\b[a-z]{2}\b/g)||[]) {
      if (!ignore.has(t)) shortWords.add(t);
    }
  }
  const converted=new Map();
  function canonical(t) {
    const known=converted.get(t);
    if(known!==undefined)return known;
    let out=t;
    if(t.length<2||ignore.has(t))out=null;
    else if(t.length===3&&t.endsWith("s")&&shortWords.has(t.slice(0,-1)))out=t.slice(0,-1);
    else if(t.length>=4&&t.length<=32&&/^[a-z]+$/.test(t))out=stemmer(t);
    if(converted.size<55000)converted.set(t,out);
    return out;
  }
  const split = t => {
    const result=tokenize(t); let n=0;
    for(const word of result){const token=canonical(word);if(token)result[n++]=token;}
    result.length=n;return result;
  };
    return {split, canonical};
  }

  function rankingRecord(doc, hints) {
    const title = doc.title.replace(/^§\s*[0-9][\w.-]*\s+/, "");
    let body = doc.source ? cleanBody(doc.source) : doc.body;
    if (doc.type === "bill" && doc.context) body += "\n" + doc.context;
    return {
      id: doc.key, title, body, bill: doc.bill, type: doc.type, hints, aliases: doc.aliases,
      structure: doc.type === "section" &&
        /\b(findings|short title|definitions|schedule|severability|rules of construction|table of contents)\b/i.test(title)
    };
  }
  function packAspects(docs, aspects) {
    const {split} = finish(splitter(docs));
    const groups = phrases => [...new Set(phrases.map(split)
      .filter(tokens => tokens.length <= 3)
      .map(tokens => tokens.join(" "))
      .filter(term => term.length >= 3 && /^[a-z0-9 ]+$/.test(term)))].join(",");
    return {
      keys: aspects.map(([key]) => key),
      rows: aspects.map(([, left, right]) => groups(left) + "|" + groups(right)).join("\n")
    };
  }
  function* setup(data, cards) {
    const index = data.searchHybrid;
    if (!index || index.version !== 3 || !root.MiniSearch) throw Error("Concept search index unavailable");
    const docs = yield* buildSources(data,cards,index.aliases);
    yield;
    const source = expand(docs, sourcePassages(data, cards, docs, index.bridges));
    yield;
    const passages = yield* slicePassages(docs);
    yield;
    for(const [list,key] of [[docs,'fullFingerprint'],[source,'sourceFingerprint'],[passages,'legalFingerprint']]){
      if((yield* sourceChecksum(list))!==index[key])throw Error("Stale concept search index");
      yield;
    }
    const byKey = new Map(docs.map(d => [d.key, d]));
    const names = docs.filter(d => d.type === "bill").flatMap(d => [d.name, d.title, ...(index.aliases[d.key] || [])].map(n => ({ key: d.key, name: nameNorm(n) })));
    const named = q => names.filter(n => n.name && n.name === nameNorm(q)).map(n => n.key);
    const exactName = q => {
      const cite = q.match(/(?:§|\bsec(?:tion)?\.?)\s*(\d+[a-z]?(?:-\d+[a-z]*)*)/i);
      if (cite) return [...new Set(named(q.slice(0, cite.index)).map(k => k + "#sec-" + cite[1].toLowerCase()).filter(k => byKey.has(k)))];
      return [...new Set(named(q))];
    };
function* lookup({docs, passages, MiniSearch}) {
  const {split, canonical} = yield* splitter(docs);
  let read = 0;
  const {hints, conditions, additions, lengths, subjectIndex} = data.searchHybrid;
  const links=new Map();
  const candidates={dictionary:null};
  function register(doc,frequency) {
    for(const t of frequency.keys()) {
      const list=links.get(t);
      if(list) list.push(doc);
      else links.set(t,[doc]);
    }
  }
  function dictionary() {
    const index=new MiniSearch({fields:["vocab"],tokenize:s=>s.split(" "),processTerm:t=>t});
    index.add({id:0,vocab:[...links.keys()].join(" ")});
    return index;
  }
  function retrieve(words) {
    const matches=new Map();
    for(const word of words) {
      const terms=links.has(word) ? [word] : [];
      if((!terms.length || true) && /^[a-z]{4,}$/.test(word)){
        const vocab=candidates.dictionary ||= dictionary();
        for (const match of vocab.search(word,{fuzzy:word.length>=7?2:1})[0]?.terms||[])
          if (match!==word) terms.push(match);
      }
      for(const term of terms) {
        for(const doc of links.get(term)) {
          let hit=matches.get(doc);
          if(!hit) {
            hit={doc,key:doc.id,score:0,heading:0,h:{terms:[],queryTerms:[]}};
            matches.set(doc,hit);
          }
          if(hit.h.queryTerms.at(-1)!==word) hit.h.queryTerms.push(word);
          if(!hit.h.terms.includes(term)) {
            hit.h.terms.push(term);
            if(doc.titleWords.has(term)) hit.heading++;
          }
        }
      }
    }
    return Array.from(matches.values());
  }

  const blocks = new Map(), byKey = new Map();
  for (const p of passages) {
    if (!blocks.has(p.key)) blocks.set(p.key, []);
    blocks.get(p.key).push(p.body);
  }
  const bills = new Set(docs.filter(d=>d.type==="section").map(d=>d.bill));
  yield;
  const records=[];
  for(const d of docs){
    if(!(++read%48))yield;
    const doc = rankingRecord(d, Object.hasOwn(hints, d.key) ? hints[d.key] : "");
    byKey.set(d.key, doc);
    records.push(doc);
  }
  yield;
  const guides = source.filter(p=>p.type==='section' && p.evidence);

  let importance,reconsider;
  const division=new Map(),ownerSets=new Map(),fieldsById=new Map();
  const profiles={get(id){
    const item=fieldsById.get(id);
    if(!item)return undefined;
    if(!item.ready){
      item.fields=item.fields.map(f=>new Set(f));
      item.ready=true;
    }
    return item.fields;
  }};
  function cacheSignals(doc,fields) {
    if(doc.type==="bill") ownerSets.set(doc.bill,new Set(fields[0].concat(fields[1],fields[3])));
    if(doc.type!=="section")return;
    fieldsById.set(doc.id,{fields,ready:false});
  }
  function features(words,hits) {
    const list=hits.slice(0,32).filter(h=>h.doc.type==="section");
    const total=words.reduce((s,t)=>s+importance(t),0)||1;
    const ceiling=hits[0]?.score||1;
    const names=new Set(words);
    const families=new Map();
    for (const h of list) {
      const b=h.doc.bill;
      const v=families.get(b)||[];
      v.push(h.score/ceiling);
      families.set(b,v);
    }
    for (const h of list) {
      const fields=profiles.get(h.key), local=division.get(h.doc.bill), owner=ownerSets.get(h.doc.bill);
      const direct=fields[0], head=fields[1], phrase=fields[2], common=fields[4];
      const ratio=h.score/ceiling;
      const votes=families.get(h.doc.bill);
      const x = [ratio,Math.sqrt(ratio),h.simple/ceiling,h.close/ceiling,
        Math.log(1+direct.size)/6,Math.log(1+phrase.size)/4,h.doc.structure?1:0,
        Math.sqrt(votes.length)/4,votes[0],votes.slice(0,4).reduce((a,b)=>a+b,0)/4,
        h.h.queryTerms.length/words.length,h.h.terms.filter(t=>!names.has(t)).length/words.length];
      const columns = new Float64Array(14);
      let last=false,lastDoc=false,longest=0,run=0;
      for (const t of words) {
        const inBody=direct.has(t), inTitle=head.has(t);
        const inSource=inBody||inTitle;
        const inHints=phrase.has(t)||(!h.omitExtra&&common?.has(t));
        const any=inSource||inHints;
        const v=importance(t)/total;
        const concentration=Math.log((local.size+1)/((local.homes.get(t)||0)+.7))/Math.log(local.size+2);
        if(inBody)columns[0]+=v;
        if(inTitle)columns[1]+=v;
        if(inSource)columns[2]+=v*concentration;
        if(inHints)columns[3]+=v;
        if(any)columns[4]+=v;
        if(inSource&&inHints)columns[5]+=v;
        if(owner?.has(t))columns[6]+=v;
        if(local.homes.has(t))columns[7]+=v;
        if(last&&any)columns[8]+=v;
        if(lastDoc&&inSource)columns[9]+=v;
        if(inSource)columns[10]=Math.max(columns[10],v);
        if(inHints)columns[11]=Math.max(columns[11],v);
        if(inSource&&owner?.has(t))columns[12]+=v;
        if(inHints&&common?.has(t))columns[13]+=v;
        run=any?run+1:0;
        longest=Math.max(longest,run);
        last=any;lastDoc=inSource;
      }
      h.features=x.concat(Array.from(columns),[longest/words.length]);
    }
    return list;
  }

  function applyWeights(list,hits,weights,mode,strength) {
    const groups=new Map();
    for(const [i,h] of hits.slice(0,32).entries()) {
      if(!h.features || (mode==="top"&&i>=5)) continue;
      const key=mode==="same"?h.doc.bill:"";
      if(!groups.has(key))groups.set(key,[]);
      const signal=h.features.reduce((s,v,j)=>s+v*weights[j],0);
      groups.get(key).push({i,h,signal,score:h.score});
    }
    for(const group of groups.values()) {
      if(group.length<2)continue;
      const values=group.map(item=>item.signal);
      const high=Math.max(...values),low=Math.min(...values);
      const order=group.map(item=>({...item, value:
        (1-strength)*item.score/(group[0].score||1)+strength*(item.signal-low)/Math.max(high-low,1)}));
      order.sort((a,b)=>b.value-a.value);
      for(const [j,pos] of group.entries()){
        hits[pos.i]=order[j].h;
        order[j].h.score=pos.score;
      }
    }
  }

function* prepareRanker(records, split, bills, config) {
  let visited=0;
  const tf = new Map();
  const pageTerms = new Map();
  const indexed = new Map();
  for (const doc of records) {
    if(!(++visited%10))yield;
    const fields = [doc.body, doc.title, doc.hints, doc.aliases].map(split);
    const frequency = new Map();
    const length = fields[0].length;
    const weights = [1/(.58 + .42*length/160), 4.5, 5, 2];
    for (let i=0;i<fields.length;i++) {
      for (const term of fields[i]) frequency.set(term,(frequency.get(term)||0)+weights[i]);
      if(i===1&&doc.type==="section"){
        const bucket=division.get(doc.bill)||{size:0,homes:new Map()};
        bucket.size++;
        for(const t of frequency.keys())bucket.homes.set(t,(bucket.homes.get(t)||0)+1);
        division.set(doc.bill,bucket);
      }
    }
    const detail=conditions[doc.id] ? split(conditions[doc.id]) : [];
    if (detail.length) {
      fields.push(detail);
      for (const word of detail) if (!frequency.has(word)) frequency.set(word,0);
    }
    if(additions[doc.id]) {
      doc.accounts=additions[doc.id].map(s=>[...new Set(split(s))]);
      for(const account of doc.accounts) for (const t of account) if(!frequency.has(t)) frequency.set(t,0);
    }
    if(doc.type==="page"){
      for(const t of frequency.keys())pageTerms.set(t,(pageTerms.get(t)||0)+1);
    }
    doc.titleWords=new Set(fields[1]);
    cacheSignals(doc,fields);
    register(doc,frequency);
    tf.set(doc.id,frequency);
    indexed.set(doc.id,fields);
  }
  const relevance = t=>Math.min(6, Math.log((records.length+1)/((links.get(t)?.length||0)+.5)));
  importance=relevance;
  reconsider=function feedback(words,hits,kind,limit,weight,start){
    if(words.length<4||hits.length<=5)return;
    const approach="end";
    const owner=hits[0].doc.bill;
    const eligible=h=>h.doc.type==="section"&&h.doc.bill===owner;
    if(!owner||!eligible(hits[0])||hits.slice(0,5).filter(eligible).length<(approach==="same"?5:4))return;
    const question=new Set(words),seen=new Map(),mass=new Map(),used=new Map();
    const top=hits.slice(0,limit),docCount=records.length;
    const each=(doc,add)=>{
      const fields=indexed.get(doc.id);
      if(!fields)return;
      for(const term of fields[0])add(term,1);
      if(kind==="text")return;
      for(const term of fields[1])add(term,3);
      for(const term of fields[2])add(term,2);
      for(const term of fields[4]||[])add(term,1.2);
      for(const line of doc.accounts||[])for(const term of line)add(term,.45);
    };
    for(const [i,h]of top.entries()){
      if(!h.score||h.doc.structure)continue;
      const count=new Map();
      each(h.doc,(term,v)=>count.set(term,(count.get(term)||0)+v));
      const prior=Math.sqrt(h.score/(hits[0].score||1))/(1+.22*i);
      let total=0;
      for(const [t,v]of count){
        if(question.has(t)){used.set(t,(used.get(t)||0)+1);continue;}
        const n=links.get(t)?.length||0;
        if(n<2||n>docCount*.26||!/^[a-z]{3,}$/.test(t)){
          count.delete(t);continue;
        }
        const z=Math.log(1+v)*Math.sqrt(relevance(t));
        count.set(t,z);
        total+=z;
      }
      if(!total)continue;
      for(const [t,v]of count)if(!question.has(t)){
        mass.set(t,(mass.get(t)||0)+prior*v/total);
        seen.set(t,(seen.get(t)||0)+1);
      }
    }
    const terms=[...mass].map(([t,v])=>[t,v*Math.sqrt(seen.get(t))])
      .sort((a,b)=>b[1]-a[1]).slice(0,12);
    const z=terms.reduce((sum,p)=>sum+p[1],0);
    if(!z)return;
    const available=hits.slice(start,Math.min(120,hits.length));
    const bids=available.map((h,i)=>{
      if(h.doc.structure||h.doc.type!=="section"||h.h.queryTerms.length<2)return {h,i,score:h.score};
      const f=profiles.get(h.key);
      if(!f)return {h,i,score:h.score};
      let gain=0,overlap=0;
      for(const [t,v]of terms){
        const level=kind==="text"?Number(f[0].has(t)):
          f[1].has(t)?1.45:f[2].has(t)?1.2:f[0].has(t)?1:f[4]?.has(t)?.75:0;
        if(level){gain+=v*level;overlap++;}
      }
      const adds=kind!=="other"||words.some(t=>(used.get(t)||0)<=1&&f.some(row=>row.has(t)));
      const extra=adds&&overlap>=2?weight*gain/z:0;
      return {i,h,score:h.score*(1+extra)};
    });
    bids.sort((a,b)=>b.score-a.score||a.i-b.i);
    const order=bids.filter(r=>eligible(r.h));
    if(approach==="single"||approach==="end"){
      const keep=hits.slice(0,5);
      const change=order.find(r=>r.i+start>=5);
      if(!change)return;
      const end=keep.findLastIndex((h,i)=>i>=start&&eligible(h)&&!h.doc.structure);
      if(end<=0||approach==="end"&&end!==4)return;
      const cutoff=order.find(r=>r.h===keep[end]);
      if(!cutoff||change.score<=cutoff.score)return;
      const pos=hits.indexOf(change.h);
      if(pos>=5)[hits[end],hits[pos]]=[hits[pos],hits[end]];
      return;
    }
    let i=0;
    for(let j=start;j<start+bids.length;j++)if(eligible(hits[j]))hits[j]=order[i++].h;
  };

  function spanMatch(fields,order) {
    const best=new Map();
    for (const [f,tokens] of fields.entries()) {
      let previous=[];
      for (const [i,t] of tokens.entries()) {
        const j=order.get(t);
        if (j===undefined) continue;
        previous=previous.filter(([pos])=>i-pos<=9);
        for (const [pos,k,word] of previous) {
          if (k===j) continue;
          const key=Math.min(k,j)*1024+Math.max(k,j);
          const importance=Math.sqrt(relevance(t)*relevance(word));
          const value=importance*(f>0 ? 1.2 : 1)*(j-k===1 ? 1 : .65)/Math.sqrt(i-pos);
          best.set(key,Math.max(best.get(key)||0,value));
        }
        previous.push([i,j,t]);
      }
    }
    return Array.from(best.values()).sort((a,b)=>b-a).slice(0,4).reduce((s,v)=>s+v,0);
  }
  function adjust(words,hits) {
    const order=new Map(words.map((t,i)=>[t,i]));
    for(const hit of hits.slice(0,120)){
      const view=indexed.get(hit.doc.id);
      const matrix=hit.omitExtra?view.slice(0,4):view;
      hit.score+=1.55*spanMatch(hit.alternate?matrix.concat(hit.alternate):matrix,order);
    }
  }
  return (query, words, hits) => {
    const terms = new Set(words);
    const articles = words.reduce((n,w)=>n+Number((pageTerms.get(w)||0)>0 &&
      (pageTerms.get(w)||0)*12 >= (links.get(w)?.length||1)),0);
    const meta = articles>=2 || /\b(this (site|project|agenda|website)|author|essay|article|philosophy|manifesto)\b/i.test(query);
    for (const hit of hits) {
      const {h,doc}=hit;
      const main = doc.type==="section" ? 1.26 :
        doc.type==="bill" ? (bills.has(doc.bill) ? .79 : 1.20) : doc.type==="page" ? (meta ? 1.15 : .46) : .78;
      hit.base = hit.score;
      if (config==="lanes") {
        hit.score*=main;
        continue;
      }
      let total=0, count=0;
      const freq = tf.get(doc.id);
      const fields=indexed.get(doc.id), extra=fields[4];
      const matches=extra ? new Set(extra.filter(t=>terms.has(t))).size : 0;
      const active=matches>=2;
      let boost=0;
      if(doc.accounts) {
        const tags=[];
        let which=0;
        for(const a of doc.accounts) {
          const descriptor=which++<(lengths[doc.id]||0);
          const common=a.filter(t=>terms.has(t));
          if(common.length<2)continue;
          const primary=profiles.get(doc.id);
          const inText=common.filter(t=>primary[0].has(t)||primary[1].has(t)).length;
          if(false && !inText)continue;
          if(common.length>=3)tags.push(a);
          const load=common.reduce((v,t)=>v+relevance(t),0)*Math.sqrt(common.length/Math.max(a.length,4));
          if(descriptor)boost=Math.max(boost,load);
        }
        if(tags.length)hit.alternate=tags;
      }
      for (const t of h.terms) {
        const f=Math.max(freq.get(t)||0,active && extra.includes(t) ? 5 : 0,hit.alternate?.some(row=>row.includes(t))?5:0);
        if (!f) continue;
        const scale=terms.has(t)?1:.56;
        total+=scale * relevance(t) * 3*f/(2+f);
        count+=scale;
      }
      const structure=doc.structure && !hit.heading ? .58 : 1;
      hit.score=main*structure*total*Math.pow(Math.min(count,h.queryTerms.length,6),.38);
      hit.phraseCredit=boost*4;
      if (!active && extra) hit.omitExtra=true;
    }
    hits.sort((a,b)=>b.score-a.score);
    for (const h of hits) h.simple=h.score;
    adjust(words,hits);
    for (const h of hits) h.close=h.score-h.simple;
    hits.sort((a,b)=>b.score-a.score);
    if (config==="topic") {
      const parents=new Map();
      for (const [i,h] of hits.slice(0,35).entries()) {
        const p=h.doc.bill;
        if (!p) continue;
        const list=parents.get(p)||[];
        if (list.length<5) list.push([h, h.score/(1+.075*i)]);
        parents.set(p,list);
      }
      const ceiling=hits[0]?.score||1;
      for (const h of hits) {
        const votes=parents.get(h.doc.bill)||[];
        const others=votes.filter(([item])=>item!==h).map(([,vote])=>vote);
        const weight=others.reduce((v,score,i)=>v+score/((i+1)*ceiling),0);
        h.score*=1+(h.doc.type==="section"?.72:.34)*weight;
      }
      hits.sort((a,b)=>b.score-a.score);
    }
    const article = hits.findIndex(h=>h.doc.type==="page");
    if (article>7 && hits[article].score>=.15*hits[0].score) hits.splice(7,0,...hits.splice(article,1));
    return hits;
  };
}

  const reorder=yield* prepareRanker(records,split,bills,"topic");
  const cues = new Map();
  for (const [key, quote, phrases] of data.searchHybrid.cues || []) {
    const doc = byKey.get(key);
    if (doc?.type !== "section" || !norm(quote) || !norm(doc.body).includes(norm(quote)))
      throw Error("Stale search quotation for " + key);
    const bank = cues.get(key) || [];
    for (const phrase of phrases) bank.push({quote, words:new Set(split(phrase))});
    cues.set(key, bank);
  }
  function cueFor(key, terms) {
    let winner = null;
    for (const {quote, words} of cues.get(key) || []) {
      let count = 0;
      for (const word of words) if (terms.has(word)) count++;
      if (count < 2 || count < .6 * words.size || (winner && count <= winner.count)) continue;
      winner = {quote, count};
    }
    return winner;
  }
  const evidence = (doc, terms) => {
    const cue = cueFor(doc.id, terms);
    if (cue) return cue.quote.replace(/[’‘]/g, "'");
    const parts=blocks.get(doc.id);
    if (!parts) return "";
    let best="", score=-1;
    for (const part of parts) {
      const match=new Set(split(part).filter(w=>terms.has(w))).size;
      if (match>score) { best=part; score=match; }
    }
    const words=best.split(" ");
    let start=0, count=0, max=-1;
    const hits=words.map(w=>split(w).some(t=>terms.has(t)));
    for (let i=0;i<words.length;i++) {
      count+=Number(hits[i]);
      if (i>=10) count-=Number(hits[i-10]);
      if (count>max) { start=Math.max(i-9,0); max=count; }
    }
    const matched = text => new Set(split(text).filter(t => terms.has(t))).size;
    let excerpt = words.slice(start,start+10).join(" ");
    let coverage = Math.max(1, matched(excerpt));
    for (const guide of guides) {
      if (guide.key !== doc.id || !matched(guide.body)) continue;
      const n = matched(guide.evidence);
      if (n >= coverage) { excerpt = guide.evidence; coverage = n; }
    }
    return excerpt.replace(/[’‘]/g,"'");
  };
function withSpellings(rank, docs, rules, split, stop) {
  const [vocabulary, totals] = data.searchHybrid.spelling;
  const frequency = new Map(vocabulary.split(" ").map((word,i) => [word, totals[i]]));
  const count=w=>frequency.get(w)||0;
  const alphabet="abcdefghijklmnopqrstuvwxyz";
  const words=w=>/^[a-z]+$/.test(w);
  const spelling="safe";
  const intendedCase=t=>/^[A-Z][a-z]{3,}$/.test(t)&&!count(t.toLowerCase());
  const shortEnough=t=>/^[a-z]{1,18}$/.test(t);
  const neighbors=new Map();
  for(const [row,line]of ["qwertyuiop","asdfghjkl","zxcvbnm"].entries()){
    for(const [i,c]of [...line].entries())neighbors.set(c,[row,i*20+[0,5,14][row]]);
  }
  const close=(x,y)=>{
    const [r,a]=neighbors.get(x),[s,b]=neighbors.get(y);
    return Math.abs(r-s)<=1&&Math.abs(a-b)<=20;
  };
  function twoKeys(word,context){
    if(!/^[a-z]{5,17}$/.test(word)||count(word))return null;
    let best=0,next=0,chosen;
    for(const [candidate,n]of frequency){
      if(word.length!==candidate.length||n<2||stop.has(candidate))continue;
      let errors=0;
      for(let j=0;j<word.length;j++)if(word[j]!==candidate[j]){
        if(!close(word[j],candidate[j])){errors=3;break;}
        if(++errors>2)break;
      }
      if(errors!==2)continue;
      const key=split(candidate)[0];
      const matches=links.get(key);
      if(!matches)continue;
      let agreement=0;
      for(const term of context){
        const posting=links.get(term);
        if(term!==key&&posting&&posting.length<600&&matches.some(d=>posting.includes(d)))agreement++;
      }
      const score=(1+Math.log(1+Math.min(n,50)))*(agreement?2+agreement:1);
      if(score>best){next=best;best=score;chosen=candidate;}
      else next=Math.max(next,score);
    }
    return best>=3.3 && best>next*1.8?chosen:null;
  }

  function nearKey(text,context){
    const candidates=[];
    for(let i=0;i<text.length;i++){
      for(const c of alphabet){
        if(text[i]===c || !close(text[i],c))continue;
        const word=text.slice(0,i)+c+text.slice(i+1);
        if(count(word)<2||stop.has(word))continue;
        const key=split(word)[0];
        const docs=links.get(key)||[];
        let overlap=0;
        for(const k of context){
          const group=links.get(k);
          if(key!==k&&group&&group.length<550&&docs.some(d=>group.includes(d)))overlap++;
        }
        const value=(1+Math.log(1+Math.min(100,count(word))))*(1+2*overlap);
        candidates.push({word,value});
      }
    }
    candidates.sort((a,b)=>b.value-a.value);
    return candidates.length && (!candidates[1] || candidates[0].value>1.4*candidates[1].value) ? candidates[0].word : null;
  }

  function joined(parts,i,context,mixed){
    const first=parts[i],sep=parts[i+1],last=parts[i+2];
    if(!first||!last||!/^(?:\s+|[-‐‑])$/.test(sep)||!shortEnough(first)||!shortEnough(last))return null;
    const text=first+last;
    if(text.length<5||text.length>23||parts[i-1]==="-"||parts[i+3]==="-")return null;
    const space=/^\s+$/.test(sep);
    const missing=!count(first)||!count(last);
    if(count(text)&&missing){
      if(space&&first.length>=2&&last.length>=2&&text.length>=6)return null;
      if(space&&((first.length===1&&count(last))||(last.length===1&&count(first))))return null;
      return text;
    }
    if(!mixed||!missing||count(text)||first.length<2||last.length<2)return null;
    if(stop.has(first)||stop.has(last)||text.length<5)return null;
    const candidate=nearKey(text,context)||plausible(text,context);
    if(!candidate||!shortEnough(candidate)||count(candidate)<2||candidate.length!==text.length)return null;
    let distance=0;
    for(let j=0;j<text.length;j++)if(text[j]!==candidate[j]){
      if(!close(text[j],candidate[j]))return null;
      distance++;
    }
    return distance===1?candidate:null;
  }

  function plausible(t,context) {
    if (count(t) || !words(t) || t.length<4 || t.length>25) return null;
    const options=new Map();
    const offer=(v,weight)=>{
      if (v!==t && count(v) && !stop.has(v)) options.set(v,Math.max(options.get(v)||0,weight));
    };
    if (rules!=="space") {
      for (let i=0;i<=t.length;i++) {
        const left=t.slice(0,i), after=t.slice(i+1);
        if (i<t.length-1) offer(left+t[i+1]+t[i]+t.slice(i+2),2.2);
        if (i<t.length) offer(left+after,t[i]===t[i+1]?1.6:.9);
        for (const a of alphabet) {
          offer(left+a+t.slice(i),.9);
          if (i<t.length) offer(left+a+after,i>0?.72:.5);
        }
      }
    }
    if (rules!=="letter") {
      for (let i=3;i<=t.length-3;i++) {
        const a=t.slice(0,i), b=t.slice(i);
        if (count(a) && count(b) && !(stop.has(a)&&stop.has(b))) {
          const cost=stop.has(a)||stop.has(b)?.68:.93;
          options.set(a+" "+b,cost);
        }
      }
    }
    const known = [];
    for (const [word,weight] of options) {
      const frequency=Math.min(...word.split(" ").map(count));
      const score=weight*(1+Math.log(1+Math.min(frequency,rules==="rare"?10:600)));
      known.push({word,score});
    }
    known.sort((a,b)=>b.score-a.score);
    if (!known.length || known[1]?.score*1.55>=known[0].score) return null;
    return known[0].word;
  }
  const revision="all";
  function simpleWord(term,context){
    if(!/^[a-z]{4,24}$/.test(term)||count(term)||ordinary(term))return null;
    const found=new Set();
    if(["swap","all","primary"].includes(revision)){
      for(let i=0;i<term.length-1;i++){
        const t=term.slice(0,i)+term[i+1]+term[i]+term.slice(i+2);
        if(t!==term&&count(t)&&!stop.has(t))found.add(t);
      }
      if(found.size===1)return Array.from(found)[0];
      found.clear();
    }
    if(["space","all","primary"].includes(revision)&&term.length>=9){
      const recognized=t=>count(t)||ordinary(t)||links.has(canonical(t));
      for(let i=4;i<=term.length-4;i++){
        const a=term.slice(0,i),b=term.slice(i);
        if(recognized(a)&&recognized(b)&&(count(a)||count(b))&&
          !stop.has(a)&&!stop.has(b))found.add(a+" "+b);
      }
      if(found.size===1)return Array.from(found)[0];
      found.clear();
    }
    if(["missing","all","primary"].includes(revision)&&term.length>=5&&term.length<16){
      for(let i=1;i<term.length;i++)for(const c of alphabet){
        const full=term.slice(0,i)+c+term.slice(i);
        if(count(full)>=3&&!stop.has(full))found.add(full);
      }
      if(found.size===1)return Array.from(found)[0];
    }
    return null;
  }

function fromUsage(query,method) {
  if(/[§"“”]|\bsec(?:tion)?\.?\s*\d/i.test(query))return null;
  const raw=Array.from(query.matchAll(/\b[a-z]{4,16}\b/g)).filter(m=>!/[’‘'\-]/.test((query[m.index-1]||"")+(query[m.index+m[0].length]||"")));
  if(!raw.length||raw.length>24)return null;
  const words=new Set(split(query)),short=words.size<=4;
  if(!words.size)return null;
  const tokenMap=new Map();
  function neighbors(s){
    const variants=new Map();
    const include=t=>{
      if(t===s||t.length<4||!count(t)||words.has(canonical(t)))return;
      const stem=canonical(t);
      if(!stem||!links.has(stem))return;
      if(!variants.has(stem)||count(t)>count(variants.get(stem)))variants.set(stem,t);
    };
    for(let i=0;i<s.length;i++){
      const before=s.slice(0,i),after=s.slice(i+1);
      include(before+after);
      if(after)include(before+after[0]+s[i]+after.slice(1));
      for(const c of alphabet){
        include(before+c+after);
        include(before+c+s[i]+after);
      }
    }
    for(const c of alphabet)include(s+c);
    return variants;
  }
  function context(t,omit){
    const docs=links.get(t);
    if(!t||!docs)return 0;
    let best=0, second=0, many=0;
    for(const doc of docs){
      let known=tokenMap.get(doc);
      if(!known){
        const sets=profiles.get(doc.id),terms=[];
        if(!sets)continue;
        for(const w of words)if(sets.some(k=>k.has(w)))terms.push(w);
        known=terms;tokenMap.set(doc,known);
      }
      let n=0,score=0;
      for(const w of known)if(w!==omit&&w!==t){
        n++;score+=.32+.28*importance(w);
      }
      if(n===0)continue;
      if(method==="phrases"){
        let phrase=0;
        for(const list of (doc.accounts||[])){
          if(!list.includes(t))continue;
          let m=0;
          for(const w of known)if(w!==omit&&w!==t&&list.includes(w))m++;
          phrase=Math.max(phrase,m);
        }
        score+=phrase*2;
      }
      if(score>best){second=best;best=score;}
      else if(score>second)second=score;
      many++;
    }
    const common=method==="evidence"?Math.min(1.6,Math.log(1+many)*.52):0;
    return (best+.32*second+common)*Math.min(1,Math.sqrt(50/docs.length)+.33);
  }
  let result=null;
  for(const m of raw){
    const term=m[0], current=canonical(term);
    if(!count(term)||(!current&&!(short&&method==="short"))||words.size<2&&current)continue;
    const near=neighbors(term);
    if(!near.size)continue;
    const baseline=context(current,current);
    let leader=0,second=0,candidate=null;
    for(const [stem,value] of near){
      const score=context(stem,current);
      if(score>leader){candidate=value;second=leader;leader=score;}
      else if(score>second)second=score;
    }
    const difference=leader-Math.max(1.22*baseline,second);
    if(!candidate||leader<1.4||difference<(method==="strict"?1.85:.88)||result&&difference<=result.margin)continue;
    result={text:query.slice(0,m.index)+candidate+query.slice(m.index+term.length),margin:difference,confident:false};
  }
  return result;
}

  function alternatives(query,strategy,limit){
    if(!/^[a-z]+(?: [a-z]+){1,4}$/.test(query))return [];
    const tokens=query.split(" "),context=new Set(split(query)),choices=[];
    if(context.size<2)return [];
    for(const [index,term]of tokens.entries()){
      if(!/^[a-z]{4,5}$/.test(term)||count(term)||ordinary(term)||stop.has(term))continue;
      const peers=new Set(context);
      peers.delete(canonical(term));
      if(!peers.size)continue;
      const options=new Map();
      function include(word,cost){
        if(word===term||word.length<3||!count(word)||stop.has(word)||tokens.includes(word))return;
        options.set(word,Math.min(options.get(word)||Infinity,cost));
      }
      for(let i=0;i<term.length;i++){
        const left=term.slice(0,i),after=term.slice(i+1);
        if(after)include(left+after[0]+term[i]+after.slice(1),.34);
        include(left+after,term[i]===term[i+1]||term[i]===term[i-1] ? .53 : 1);
        for(const c of alphabet){
          include(left+c+after,term[i]!==c&&close(c,term[i])?.78:1.42);
          include(left+c+term.slice(i),1);
        }
      }
      for(const c of alphabet)include(term+c,1);
      for(const [word,freq]of frequency){
        if(word.length!==term.length||freq<1||!words(word)||stop.has(word))continue;
        let i=0;
        while(i<term.length&&word[i]===term[i])i++;
        if(i===term.length)continue;
        let j=term.length-1;
        while(j>i&&term[j]===word[j])j--;
        if(j===i)continue;
        const x=term.slice(i,j+1),y=word.slice(i,j+1);
        if(strategy!=="slide"){
          let near=0;
          for(let k=0;k<x.length;k++){
            if(x[k]===y[k])continue;
            if(!close(x[k],y[k])){near=3;break;}
            if(++near>2)break;
          }
          if(near===2)include(word,1.47);
        }
        if(strategy==="keys"||!i)continue;
        if(x.slice(0,-1)===y.slice(1)||x.slice(1)===y.slice(0,-1)){
          const adjacent=close(x[0],y[0])||close(x.at(-1),y.at(-1));
          include(word,adjacent?1.54:2.06);
        }
      }
      const tested=new Map();
      for(const [word,cost]of options){
        const key=canonical(word),list=links.get(key);
        if(!key||!list||peers.has(key))continue;
        let best=0,next=0,repeated=0;
        for(const doc of list){
          const fields=profiles.get(doc.id);
          if(!fields)continue;
          const direct=fields[0].has(key)||fields[1].has(key);
          let sum=0,n=0;
          for(const p of peers){
            const score=fields[1].has(p)?1.3:fields[0].has(p)?1:fields[2].has(p)?.7:fields[4]?.has(p)?.6:0;
            if(!score)continue;
            n++;sum+=score*(.45+importance(p)*.18);
          }
          if(!n)continue;
          let bonus=0;
          if(strategy!=="body"){
            for(const a of doc.accounts||[])if(a.includes(key)){
              let together=0;
              for(const p of peers)if(a.includes(p))together++;
              bonus=Math.max(bonus,together*1.6);
            }
          }
          repeated++;
          const score=sum*(direct?1.15:.77)+bonus+(fields[1].has(key)?.5:0);
          if(score>best){next=best;best=score;}
          else next=Math.max(score,next);
        }
        const support=best+.28*next+.26*Math.log(1+repeated);
        const common=Math.log(1+Math.min(count(word),150));
        const amount=Math.min(1,Math.sqrt(45/list.length)+.35);
        const value=(1.35+.38*common+limit*support*amount)/(cost+.44);
        const current=tested.get(key);
        if(!current||current.value<value)tested.set(key,{word,value,support});
      }
      const ranked=[...tested.values()].filter(r=>r.support>0).sort((a,b)=>b.value-a.value);
      for(const entry of ranked.slice(0,3)){
        const raw=tokens.slice();raw[index]=entry.word;
        choices.push({...entry,text:raw.join(" ")});
      }
    }
    return choices.sort((a,b)=>b.value-a.value);
  }

  function other(query) {
    if (/[§"“”]|\b(?:sec(?:tion)?\.?)\s*\d/i.test(query)) return null;
    const parts = query.match(/[a-zA-Z0-9]+|[^a-zA-Z0-9]+/g)||[];
    let changed=0, confident=false;
    const sentence=query.match(/[a-zA-Z]+/g)?.length>=7;
    const context=new Set(split(query));
    for (let i=0;i<parts.length;i++) {
      const raw=parts[i];
      const a=(["case","merged","safe"].includes(spelling)&&intendedCase(raw))?raw.toLowerCase():raw, b=parts[i+2];
      if(sentence&&changed<3&&['space','all','primary'].includes(revision)&&
         words(a)&&b&&words(b)&&parts[i+1]===' '&&a.length>=3&&b.length>=3&&
         count(a)&&count(b)&&count(a+b)>=4&&Math.min(count(a),count(b))<150&&!stop.has(a)&&!stop.has(b)){
        parts.splice(i,3,a+b);confident=true;changed++;continue;
      }
      if(changed<3&&["edge","mist","merged","safe"].includes(spelling)){
        const word=joined(parts,i,context,spelling!=="edge");
        if(word){
          parts.splice(i,3,word);changed++;
          confident ||= count(word)>=4 && (!count(a)||!count(b));
          continue;
        }
      }
      if (!words(a) || changed>=3 || a.length<2 || parts[i-1]==="-" || parts[i+1]==="-") continue;
      if (rules!=="letter" && parts[i+1]===" " && b && words(b) && b.length>=2 &&
          (!count(a)||!count(b)) && count(a+b) && (a+b).length>=6) {
        confident ||= (!count(a)&&!count(b)&&count(a+b)>=3);
        confident ||= sentence && ['trust','all','primary'].includes(revision) && !count(a)&&!count(b);
        parts.splice(i,3,a+b);
        changed++;
        continue;
      }
      if(ordinary(a))continue;
      const detected=sentence?simpleWord(a,context):null;
      let replacement=detected||plausible(a,context);
      if(detected&&(a.length>=5||replacement.includes(' ')))confident=true;
      if(!replacement)replacement=twoKeys(a,context);
      else if(context.size<=4&&a.length<=6&&replacement.length===a.length&&
          [...a].filter((k,j)=>k!==replacement[j]).length===1&&
          [...a].some((k,j)=>k!==replacement[j]&&!close(k,replacement[j]))){
        const other=twoKeys(a,context);
        if(other){replacement=other;confident=true;}
      }
      if (replacement && split(a).join(" ")!==split(replacement).join(" ")) {
        if(sentence&&['trust','all','primary'].includes(revision)&&(replacement.includes(' ')||(a.length>=5)&&
            (replacement.length===a.length&&[...a].sort().join('')===[...replacement].sort().join(''))))confident=true;
        parts[i]=replacement;
        changed++;
      }
    }
    return changed?{text:parts.join(""),confident}:null;
  }
  function compatible(query,mode){
    if(!/^[A-Za-z][a-z]*(?: [a-z]+){1,4}$/.test(query)||query.length>90)return null;
    const input=query.toLowerCase().split(" ");
    const unknown=input.flatMap((term,i)=>term.length>=3&&term.length<=19&&!count(term)&&!ordinary(term)&&!stop.has(term)?[i]:[]);
    if(unknown.length!==2)return null;
    const [a,b]=unknown;
    function offer(raw) {
      const possible=new Map();
      const save=(word,cost)=>{
        if(raw===word||word.length<3||!count(word)||stop.has(word)||input.includes(word))return;
        const token=canonical(word);
        if(!token||!links.has(token))return;
        const old=possible.get(token);
        const gain=.26*Math.log(1+Math.min(count(word),100))+.35*importance(token)-cost;
        if(!old||gain>old.gain)possible.set(token,{word,token,gain,cost});
      };
      for(let i=0;i<=raw.length;i++){
        const first=raw.slice(0,i),rest=raw.slice(i+1),t=raw[i];
        if(t){
          save(first+rest,raw[i-1]===t||raw[i+1]===t?.32:1.12);
          if(rest)save(first+rest[0]+t+rest.slice(1),.37);
        }
        for(const ch of alphabet){
          if(t&&ch!==t)save(first+ch+rest,close(t,ch)?.84:1.93);
          save(first+ch+raw.slice(i),.98);
        }
      }
      return [...possible.values()].sort((x,y)=>y.gain-x.gain).slice(0,8);
    }
    const left=offer(input[a]),right=offer(input[b]);
    if(!left.length||!right.length)return null;
    const context=[...new Set(input.flatMap((word,i)=>i===a||i===b?[]:split(word)))];
    const tries=[];
    for(const x of left)for(const y of right){
      if(x.token===y.token)continue;
      const l=links.get(x.token),r=links.get(y.token);
      const [small,other]=l.length<r.length?[l,y.token]:[r,x.token];
      let common=0,best=0,next=0;
      for(const d of small){
        const f=profiles.get(d.id);
        if(!f||!f.some(tokens=>tokens.has(other))&&!d.accounts?.some(row=>row.includes(other)))continue;
        const text=t=>f[1].has(t)?1.65:f[0].has(t)?1:f[2].has(t)?.82:f[4]?.has(t)?.76:0;
        const both=tokens=>tokens.includes(x.token)&&tokens.includes(y.token);
        let score=Math.min(text(x.token),text(y.token)) + Number(f[2].has(x.token)&&f[2].has(y.token));
        if(d.accounts?.some(both))score+=1;
        for(const word of context)score+=Math.min(1.5,text(word))*(.4+importance(word)*.24);
        if(score>best){next=best;best=score;}else next=Math.max(next,score);
        common++;
      }
      if(!common&&mode!=="alone")continue;
      const support=best+.25*next+.23*Math.log(1+common);
      const strength=mode==="alone"?0:mode==="broad"?.65:1.55;
      const energy=x.gain+y.gain+strength*support;
      const raw=input.slice();
      raw[a]=x.word;raw[b]=y.word;
      tries.push({text:raw.join(" "),cost:x.cost+y.cost,support,energy});
    }
    tries.sort((l,r)=>r.energy-l.energy);
    const head=tries[0];
    if(!head||head.cost>3.1)return null;
    const delta=head.energy-(tries[1]?.energy??-100);
    head.clear=delta>=1&&head.cost<2.5&&head.support>=1.3;
    return head;
  }
  function combinedPair(query,mode){
    const before=original(query);
    const choice=compatible(query,mode);
    if(!choice||mode==="strict"&&!choice.clear)return before;
    const next=rank(choice.text);
    if(!next.length)return before;
    const together=mode==="hybrid"&&choice.clear;
    const rankFirst=(mode==="first"||mode==="loose"||mode==="hybrid")&&(choice.clear||mode==="loose");
    const limit=together?2:1;
    const out=before.slice(),scores=out.slice(0,5).map(h=>h.score);
    for(let j=0;j<limit;j++){
      const candidate=next[j];
      if(!candidate?.supported)continue;
      const ix=out.findIndex(h=>h.key===candidate.key);
      const slot=rankFirst?j:Math.min(out.length,4);
      if(ix>=0&&ix<=Math.max(slot,j))continue;
      if(ix>=0)out.splice(ix,1);
      out.splice(slot,0,{...candidate,score:scores[slot]||candidate.score});
    }
    for(const [i,score]of scores.entries())out[i].score=score;
    return out.slice(0,110);
  }

  const original=query=>{
    const primary=rank(query);
    const eligible=/^[a-z]+(?: [a-z]+){1,4}$/.test(query);
    const better=eligible?alternatives(query,"both",2):[];
    const old=other(query);
    let second=old||(eligible&&fromUsage(query,"phrases"));
    if(better.length&&primary.length>=5){
      if(second?.confident)return mergeAlternative();
      const before=mergeAlternative();
      if(before.length<5)return before;
      const source=better.filter(r=>r.text!==second?.text);
      for(const [idx,e]of source.slice(0,1).entries()){
        if(idx&&e.value<better[0].value*.69)break;
        const first=rank(e.text)[0];
        if(!first?.supported)continue;
        const position=before.findIndex(h=>h.key===first.key);
        if(position>=0&&position<5)continue;
        if(position>=5)before.splice(position,1);
        const target=4-idx;
        before.splice(target,0,{...first,score:before[target].score});
      }
      const best=better[0],ratio=best.value/(better[1]?.value||.01);
      if(best.text!==second?.text&&ratio>=1.25){
        const candidate=rank(best.text)[0];
        const at=before.findIndex(h=>h.key===candidate?.key);
        if(at>0&&at<5&&candidate.supported){
          const same=byKey.get(before[0].key)?.bill===byKey.get(candidate.key)?.bill;
          const free=before[0].score<before[at].score*1.5;
          const shouldMove=best.support>=2.4;
          if(shouldMove){
            const scores=before.slice(0,at+1).map(h=>h.score);
            before.unshift(...before.splice(at,1));
            for(const [i,s]of scores.entries())before[i].score=s;
          }
        }
      }
      return before.slice(0,110);
    }
    return mergeAlternative();
    function mergeAlternative(){
    if (!second) return primary;
    const cut=second.confident?.02:.29;
    if(second.margin){
      if(second.margin<0.9)return primary;
      const required=new Set(split(query));
      const altered=new Set(split(second.text));
      const rankSignal=(h,terms)=>{
        const d=byKey.get(h.key);
        if(!d)return 0;
        const active=new Set(split(d.title+' '+d.body));
        return [...terms].filter(t=>active.has(t)).length;
      };
      const support=Math.max(0,...primary.slice(0,5).map(h=>rankSignal(h,required)));
      const candidate=rank(second.text)[0];
      if(!candidate||primary.length<5)return primary;
      const at=primary.findIndex(h=>h.key===candidate.key);
      if(at>=0&&at<5)return primary;
      if(at>=5)primary.splice(at,1);
      primary.splice(4,0,{...candidate,score:primary[4].score});
      return primary.slice(0,110);
    }
    const alternative=rank(second.text);
    if (!primary.length || !alternative.length) return primary.length?primary:alternative;
    const firstWeight=primary[0].score||1, secondWeight=alternative[0].score||1;
    const scores=new Map(primary.map(h=>[h.key,{...h,score:cut*h.score/firstWeight}]));
    for (const hit of alternative) {
      const old=scores.get(hit.key);
      const entry=old||{...hit,score:0};
      entry.score+=(1-cut)*hit.score/secondWeight;
      entry.supported ||= hit.supported;
      if (hit.evidence) entry.evidence=hit.evidence;
      if(second.confident && hit.focus)entry.focus=hit.focus;
      if (hit.focus) entry.focus=hit.focus;
      scores.set(hit.key,entry);
    }
    return [...scores.values()].sort((a,b)=>b.score-a.score).slice(0,110);
    }
  };
  return query=>combinedPair(query,"hybrid");
}

  function passage(body,terms,old) {
    if (!body || body.length<=290) return body;
    const cuts=[0];
    for (const m of body.matchAll(/(?:[.?!]["'”’)]*\s+(?=(?:\([a-z0-9]+\)\s+)?[A-Z0-9“"])|\n\s*\n)/g)) {
      const pos=m.index;
      if (body[pos]==="." && /(?:\b[A-Z]|\b(?:No|Mr|Mrs|Ms|Dr|St|Sec|Pub|Inc|Jr|Stat|Rep|Sen))$/.test(body.slice(Math.max(0,pos-8),pos))) continue;
      if (pos+1-cuts.at(-1)<45 && !m[0].includes("\n")) continue;
      cuts.push(pos+m[0].length);
    }
    if(cuts.at(-1)!==body.length) cuts.push(body.length);
    const position=old && body.toLowerCase().indexOf(old.toLowerCase());
    let best=-1, from=0,to=body.length;
    const chunks=[];
    for(let i=1;i<cuts.length;i++) {
      const start=cuts[i-1],end=cuts[i];
      const text=body.slice(start,end);
      const words=split(text);
      const frequency=new Map();
      for(const word of words) if(terms.has(word)) frequency.set(word,(frequency.get(word)||0)+1);
      chunks.push({start,end,frequency,words:words.length});
    }
    for(let i=0;i<chunks.length;i++) {
      const start=chunks[i].start;
      const counts=new Map();
      let length=0;
      for(let j=i;j<Math.min(chunks.length,i+3);j++) {
        const part=chunks[j];
        const end=part.end;
        const span=end-start;
        if (j>i && span>405) break;
        for(const [w,count] of part.frequency) counts.set(w,(counts.get(w)||0)+count);
        length+=part.words;
        let quality=0;
        for(const [t,n] of counts) quality+=importance(t)*n*2.1/(n+.76+.34*length/28);
        const at=Number(!!old&&position>=start&&position<end);
        const value=at*1000+quality*.10+Math.min(span,280)/110;
        if(value>best) {best=value;from=start;to=end;}
      }
    }
    return (from?"…":"")+body.slice(from,to).trim()+(to<body.length?"…":"");
  }

  function clauseView(body,doc,terms,mode,excerpt,visible) {
    if (doc.type!=="section" || body.length<220) return "";
    const original=visible.replace(/^…|…$/g,"").trim();
    const start=body.indexOf(original);
    if(start<0 || !original) return "";
    const end=start+original.length;
    const bars=[0];
    const marker=/(?:^|[.?!]\s+|\n\s*)(?=\([a-z](?:-\d+)?\)\s+[A-Z“"])/g;
    for(const m of body.matchAll(marker)) {
      const n=m.index+m[0].length;
      if(n>0 && n< body.length && n>bars.at(-1))bars.push(n);
    }
    if(bars.length<2) return "";
    bars.push(body.length);
    const weight=t=>1+Math.sqrt(importance(t));
    const anchors=[];
    const cue = cueFor(doc.id, terms);
    if (cue) {
      const where = body.toLowerCase().indexOf(cue.quote.replace(/[’‘]/g, "'").toLowerCase());
      if (where >= 0) anchors.push([where, cue.count * 2]);
    }
    const boundary=/(?:\bexcept(?:ion|ions)?\b|\bunless\b|\bwithout regard to\b|\bnotwithstanding\b|\b(?:do|does|shall) not (?:include|apply|depend|constitute|require|prevent|preclude|affect|mean)\b|(?:is|are) not\b.{0,28}\b(?:if|when|where|under|within|for purposes)\b|\b(?:limits?|exclusions?|exemptions?|exceptions?|special rule) (?:for|on|to)\b)/i;
    const lines=[];
    for(let k=1;k<bars.length;k++) {
      const a=bars[k-1],b=bars[k];
      if(b-a>2200 && !boundary.test(body.slice(a,b)))continue;
      const cuts=[a];
      for(const m of body.slice(a,b).matchAll(/[.?!]["'”’)]*\s+(?=[A-Z“"])/g)) {
        const x=a+m.index+m[0].length;
        if(x-cuts.at(-1)<77 || /(?:\b[A-Z]|\b(?:No|Sec|Pub|Stat))\.$/.test(body.slice(x-12,x).trim()))continue;
        cuts.push(x);
      }
      cuts.push(b);
      for(let i=1;i<cuts.length;i++) {
        let from=cuts[i-1],to=cuts[i];
        if(to-from>505 || to-from<50 || (from>=start && to<=end+1)) continue;
        const label=body.slice(from,to).trim();
        const distinct=new Set(split(label).filter(t=>terms.has(t)));
        const anchor=Math.max(0,...anchors.filter(([x])=>x>=from&&x<to).map(pair=>pair[1]));
        const quality=Array.from(distinct).reduce((s,t)=>s+weight(t),0);
        const limit=boundary.test(label);
        const heading=from===a && /^\([a-z](?:-\d+)?\)\s/.test(label);
        const head=heading?label.match(/^.{5,74}?\.\s/)?.[0]:"";
        const headWeight=head?[...new Set(split(head).filter(t=>terms.has(t)))].length:0;
        const narrow=limit && (heading || distinct.size>=2 || a<end && b>start || anchor>0);
        const score=(1+quality+headWeight*2.6+(narrow?4:0)+Number(heading)+anchor*.82)/Math.sqrt(.65+label.length/580);
        lines.push({from,to,narrow,anchor,label,score,quality,headWeight,heading});
      }
    }
    const ordered=lines.filter(l=>l.narrow || l.anchor>=4 || l.headWeight>=2).sort((a,b)=>b.score-a.score);
    const orphan=/^(?:and |or |but |provided |except |unless |subject to |which |nor |as defined |including )/i.test(original) && start>0;
    if(orphan){
      let a=0,b=0;
      for(let i=1;i<bars.length;i++)if(bars[i]>start){a=bars[i-1];b=bars[i];break;}
      if(b>a && b-a<=600) return span(a,b);
      const intro=lines.find(p=>p.narrow && p.from<start && p.quality>0);
      if(intro)return span(intro.from,intro.to);
      if(bars[1]<=510 && boundary.test(body.slice(0,bars[1])))return span(0,bars[1]);
    }
    const primary=ordered[0];
    if(!primary)return "";
    function span(a,b){
      return (a>0?"…":"")+body.slice(a,b).trim()+(b<body.length?"…":"");
    }
    function include(l,cap){
      if(!l || (l.from<end && l.to>start))return "";
      let a=start,b=end,c=l.from,d=l.to;
      if(l.to<=start)[a,b,c,d]=[l.from,l.to,start,end];
      if(d-a<=cap)return span(a,d);
      if(b-a+d-c+4>cap)return "";
      return span(a,b).replace(/…$/,"")+" … "+span(c,d).replace(/^…/,"");
    }
    const nearest=ordered.find(l=>l.narrow && l.from>=end && l.from-end<650 && (l.heading || l.quality>0));
    const heading=ordered.find(l=>l.headWeight>=2&&l.narrow);
    if(heading) return include(heading,540) || span(heading.from,heading.to);
    const close=ordered.find(l=>l.narrow && l.from>=end && l.from-end<460 && l.heading && l.from>=start);
    for(const l of ordered){
      if(!l.narrow || l.quality<2 || !l.heading && l.quality<5) continue;
      const union=include(l,565);
      if(union)return union;
    }
    return include(close,675);
    if(mode==="limit")return include(nearest,675);
    const support=Array.from(new Set(split(original).filter(t=>terms.has(t)))).reduce((s,t)=>s+weight(t),0);
    const replace=primary.score>support*1.2+2 && (primary.quality>=4 || primary.anchor>=5 || primary.headWeight>=2);
    const view=span(primary.from,primary.to);
    if(mode==="margins")return replace?view:"";
    if(mode==="parallel")return include(nearest,675) || include(primary,575) || (replace?view:"");
    const backed=ordered.find(l=>l.anchor>=5 && l.score>support*.9+1 && (l.narrow || l.headWeight>0 || l.quality>=3));
    return (backed && (include(backed,560) || span(backed.from,backed.to))) || include(nearest,680) || (replace && primary.narrow ? view : "");
  }

  const namedDocs=records.filter(d=>d.type==="bill"&&bills.has(d.bill)).map(d=>({
    key:d.bill,title:norm(d.title).replace(/^the /,"")
  })).filter(d=>d.title.length>6 && d.title.includes(" "));
  const aliasTitle=new Map();
  for(const d of records) if(d.type==="section") {
    const headings=aliasTitle.get(d.bill)||[];
    const title=norm(d.title.replace(/^§\s*[\w.-]+\s+/,""));
    const content=[...new Set(split(title))];
    if(title.length>=6 && (content.length>=2 || title.split(" ").length>=3))headings.push({d,title,content});
    aliasTitle.set(d.bill,headings);
  }
  function namedClause(query,words,hits,rule){
    if(!hits.length) return false;
    const plain=" "+norm(query)+" ";
    const explicit=namedDocs.filter(b=>plain.includes(" "+b.title+" "));
    if(explicit.length!==1)return false;
    const item=explicit[0];
    if(rule==="guard")return true;
    const rest=plain.replace(" "+item.title+" "," ");
    const tokens=new Set(split(rest));
    const options=[];
    for(const section of aliasTitle.get(item.key)||[]) {
      const direct=rest.includes(" "+section.title+" ");
      const count=section.content.filter(t=>tokens.has(t)).length;
      if(direct || (rule==="stem"&&count>=2&&count/section.content.length>=.8)){
        options.push({...section,weight:(direct?100:0)+count+section.title.length/1000});
      }
    }
    options.sort((a,b)=>b.weight-a.weight);
    const highest=options.filter(o=>o.weight===options[0].weight);
    if(highest.length && new Set(highest.map(o=>o.title)).size===1){
      const selected=highest.slice(0,5).reverse();
      for (const item of selected) {
        const doc=item.d;
        const j=hits.findIndex(h=>h.key===doc.id);
        const hit=j>=0?hits.splice(j,1)[0]:{key:doc.id,doc,h:{terms:[],queryTerms:item.content}};
        hit.score=(hits[0]?.score||hit.score||1)+1;
        hits.unshift(hit);
      }
    }
    return true;
  }

  function otherSource(query,words,hits,mode) {
    if(namedClause(query,words,hits,"phrase"))return;
    if(words.length<4 || hits.length<6 || !hits[0].score)return;
    const top=hits.slice(0,5);
    const seen=new Set(top.map(h=>h.doc.bill).filter(Boolean));
    const left=top.filter(h=>h.doc.type==="section"&&!h.doc.structure);
    if(left.length<3 || !seen.size)return;
    const active=new Set(words);
    const prior=new Set();
    for (const h of left)for(const t of h.doc.titleWords)if(active.has(t))prior.add(t);
    const candidates=[];
    for(const h of hits.slice(5,32)) {
      const d=h.doc;
      if (d.type!=="section"||d.structure||seen.has(d.bill)||h.score<hits[4].score*.46)continue;
      const title=[...d.titleWords].filter(t=>/[a-z]/.test(t));
      if(title.length<2)continue;
      let similarity=0, terms=0;
      for(const a of left) {
        const first=[...a.doc.titleWords].filter(t=>/[a-z]/.test(t));
        const common=title.filter(t=>a.doc.titleWords.has(t));
        if(common.length<2)continue;
        const match=common.length/(title.length+first.length-common.length);
        if(match>similarity){
          similarity=match;
          terms=common.filter(t=>active.has(t)).length;
        }
      }
      const fields=profiles.get(d.id);
      const source=words.filter(t=>fields[0].has(t)||fields[1].has(t));
      const heading=title.filter(t=>active.has(t));
      const distinct=heading.filter(t=>prior.has(t)).length;
      const ratio=h.score/hits[4].score;
      const min=mode==="multiple"?1:2;
      const related=mode==="similar"?similarity>=.52:similarity===1;
      const lexical=mode==="explicit" && distinct>=2 && heading.length*2>=title.length && ratio>=.66;
      const match=mode==="squeeze"?seen.size===1 && ratio>=.68 && source.length>=4:
        (related && terms>=min && source.length>=2)||lexical;
      if(mode==="single"&&seen.size!==1)continue;
      if(mode==="both"&&source.length<4)continue;
      if(!match)continue;
      candidates.push({h,quality:ratio*(1+.4*similarity+.08*source.length)});
    }
    candidates.sort((a,b)=>b.quality-a.quality);
    if(!candidates.length)return;
    const chosen=candidates[0].h;
    hits.splice(hits.indexOf(chosen),1);
    chosen.score=(hits[3].score+hits[4].score)/2;
    hits.splice(4,0,chosen);
  }

function front(hits,words){
  const nearby=hits.slice(0,30), method="near";
  const version="stable", amount=6;
  const scores=nearby.map(h=>h.score);
  const order=nearby.map((h,i)=>{
    const credit=h.phraseCredit||0;
    const participating=!!h.alternate?.length;
    const admit=version==="longer"?false:participating;
    const bonus=admit?credit*1.5:0;
    return {h,i,bid:h.score+bonus,score:h.score+credit};
  });
  order.sort((a,b)=>b.bid-a.bid);
  const first=order.slice(0,5);
  const usePairs=amount>0&&words.length>=3&&(version==="longer"?words.length>=7:
    version==="head"?first.some(r=>r.h.heading>=2):first.some(r=>r.h.phraseCredit>0));
  if(usePairs){
  const position=new Map(words.map((t,i)=>[t,i]));
  const docs=new Map(), df=new Map();
  function evidence(hit){
    const {doc}=hit;
    const result=new Map();
    const remember=(key,n)=>result.set(key,Math.max(n,result.get(key)||0));
    const source=[doc.body,doc.title].map(split);
    if(method!=="body")source.push(split(doc.hints),...(doc.accounts||[]));
    for(const tokens of source){
      let previous=[];
      for(let i=0;i<tokens.length;i++){
        const t=tokens[i];
        const j=position.get(t);
        if(j===undefined)continue;
        previous=previous.filter(([k])=>i-k<8);
        if(method==="whole"){
          remember("span",new Set([...previous.map(p=>p[1]),j]).size);
        }
        if(method==="balance"||method==="whichever")remember(t,importance(t));
        for(const [k,other,term] of previous) {
          if(j===other)continue;
          const distance=Math.abs(j-other);
          if(!["near","whichever","pinned"].includes(method)&&distance>1)continue;
          if(method==="ordered"&&(j-other!==1||i-k!==1))continue;
          const id=Math.min(j,other)+"-"+Math.max(j,other);
          const strength=(j-other===1 && i-k===1 ? 1.5 : .8)
             * Math.sqrt(importance(t)*importance(term)/((i-k)*distance));
          remember(id,strength);
        }
        previous.push([i,j,t]);
      }
    }
    for(const k of result.keys())df.set(k,(df.get(k)||0)+1);
    docs.set(hit,result);
  }
  if(words.length>=3)for(const hit of nearby)evidence(hit);
  function pairScore(hit) {
    if(words.length<3)return 0;
    if(method==="whole")return Math.pow(Math.max(0,(docs.get(hit).get("span")||1)-1),1.7);
    let result=0;
    for(const [k,v]of docs.get(hit)){
      result+=v*Math.sqrt(Math.log((nearby.length+.5)/(df.get(k)||.1)));
    }
    return result;
  }

    for(const r of first){
      if(version==="credit"&&!r.h.phraseCredit)continue;
      const bonus=amount*pairScore(r.h);
      r.score+=version==="stable"?Math.min(.20*r.h.score,bonus):bonus;
    }
  }
  first.sort((a,b)=>b.score-a.score||a.i-b.i);
  order.splice(0,5,...first);
  for(const [i,{h}]of order.entries()){h.score=scores[i];hits[i]=h;}
}
function makeQuantities() {
  const names="zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
  const tens="twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
  const digits=String.raw`(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?`;
  const words="(?:(?:"+tens.join("|")+")(?:(?:-|\\s)(?:"+names.slice(1,10).join("|")+"))?|"+names.join("|")+")";
  const numeric="(?:"+digits+"|"+words+")";
  const unit="(percent|%|(?:hour|day|week|month|year|dollar)s?)";
  const multiple="(thousand|million|billion|trillion)";
  const re=new RegExp("(?<![\\w$.,+\\-])(?:\\$\\s*("+digits+")(?:\\s*"+multiple+"\\b|([kmbt])\\b)?(?![\\w]|[.,]\\d)|("+numeric+")(?:[ -]"+multiple+")?(?:\\s+|-|(?=%))"+unit+"(?!\\w))","gi");
  const scale={thousand:3,k:3,million:6,m:6,billion:9,b:9,trillion:12,t:12};
  function exact(raw,power) {
    const parts=raw.toLowerCase().split(/[- ]/);
    let v=raw.replaceAll(",","");
    if(names.includes(parts[0]))v=String(names.indexOf(parts[0]));
    else if(tens.includes(parts[0]))v=String(10*(2+tens.indexOf(parts[0]))+(parts[1]?names.indexOf(parts[1]):0));
    const [a,b=""]=v.split(".");
    const units=(a+b.slice(0,power).padEnd(power,"0")).replace(/^0+(?=\d)/,"");
    const fraction=b.slice(power).replace(/0+$/,"");
    return units+(fraction?"."+fraction:"");
  }
  return (raw,mode="all")=>{
    const values=new Set();
    for(const m of raw.toLowerCase().matchAll(re)) {
      if(m[6]==="percent"&&/^\s+points?\b/i.test(raw.slice(m.index+m[0].length)))continue;
      const before=raw.slice(Math.max(0,m.index-32),m.index);
      if(/(?:\b(?:hundred|million|thousand|billion|trillion)(?:\s+and)?\s+|\d[./]|\d-\s*|[+-]\s+)$/i.test(before))continue;
      if(mode==="digits"&&!/\d/.test(m[0]))continue;
      const unit=m[1]?"dollar":m[6].startsWith("percent")?"%":m[6].replace(/s$/,"");
      const factor=scale[m[2]||m[3]||m[5]]||0;
      if(factor&&unit!=="dollar")continue;
      const money=unit==="dollar"||unit==="%";
      if(mode==="cash"&&!money||mode==="period"&&money)continue;
      values.add(unit+"="+exact(m[1]||m[4],factor));
    }
    return values;
  };
}

const quantities=makeQuantities();
const measurements=new Map();
function compareQuantities(query,words,hits,mode,weight) {
  if(hits.length<2 || !words.length || /[“”"§]/.test(query))return;
  const units=quantities(query,mode);
  if(!units.size)return;
  const options=hits.slice(0,mode==="first"?5:mode==="broader"?110:40);
  const before=options.map(h=>h.score);
  const limit=before[0];
  function amount(h) {
    if(!measurements.has(h.key))measurements.set(h.key,quantities(h.doc.title+" "+h.doc.body));
    return measurements.get(h.key);
  }
  const requested=new Set(units),group=new Map();
  for(const h of options)for(const v of amount(h)){
    if(requested.has(v))group.set(v,(group.get(v)||0)+1);
  }
  if(!group.size)return;
  const text=words.filter(w=>!/\d/.test(w)&&!/^(year|week|month|day|hour|dollar|million|thousand|billion|trillion|percent)$/.test(w));
  const ranking=options.map(h=>{
    const v=amount(h);
    const matching=Array.from(group.keys()).filter(t=>v.has(t));
    let bonus=0;
    if(matching.length>0) {
      const context=h.h.terms.filter(t=>text.includes(t)).length;
      const specificity=matching.map(t=>1/Math.sqrt(1+.28*(group.get(t)-1)));
      const multiplier=mode==="aware"?Math.min(1,context/2):1;
      bonus=weight*multiplier*Math.max(...specificity)*Math.sqrt(matching.length)*limit;
    }
    return {h,score:h.score+bonus};
  });
  ranking.sort((a,b)=>b.score-a.score);
  for(const [i,{h}]of ranking.entries()){
    hits[i]=h;
    h.score=before[i];
  }
}

const own = new Map(data.searchHybrid.references.map(([key,edges]) => [key, new Map(edges)]));
function promoteCitations(hits,words,mode,share) {
  if(hits.length<2 || words.length<4)return;
  const first=hits[0];
  if(first.doc.type!=="section")return;
  const items=hits.slice(0,mode==="paired"?30:5);
  const before=items.map(t=>t.score);
  const pool=mode==="paired"?items.slice(0,3):[first];
  const credits=items.map(h=>{
    if(h.doc.type!=="section"||h.doc.structure)return 0;
    const links=own.get(h.key);
    const number=links?.size||0;
    const reversed=mode==="anchor";
    let top=0;
    for(const [i,leader] of pool.entries()){
      if(leader===h)continue;
      const edge=reversed?own.get(leader.key)?.get(h.key):links?.get(leader.key);
      if(edge===undefined)continue;
      const tests=!!h.alternate?.length, confirmed=!!h.phraseCredit;
      if(!["incoming","anchor"].includes(mode)&&!edge)continue;
      if(mode==="extra"&&!tests)continue;
      if(mode==="specific"&&(!tests||number>2))continue;
      if(mode==="voted"&&!confirmed)continue;
      if(mode==="paired"&&!tests&&!confirmed)continue;
      const emphasis=mode==="voted"&&tests?1:.88;
      const factor=["voted","extra","specific","paired"].includes(mode)?
         emphasis/Math.sqrt(1+.32*Math.max(0,number-1)):1;
      top=Math.max(top,factor*leader.score/(i+1));
    }
    return top*share;
  });
  if(!credits.some(Boolean))return;
  const next=items.map((h,i)=>({h,score:h.score+credits[i]})).sort((a,b)=>b.score-a.score);
  for(const [i,{h}] of next.entries()) {
    hits[i]=h;
    h.score=before[i];
  }
}

function byPart(query,words,hits,version,weight) {
  if(words.length<6 || hits.length<6 || /[“”"§]/.test(query))return;
  const parent=hits[0].doc.bill;
  if(!parent||hits[0].doc.type!=="section")return;
  const backing=hits.slice(0,5).filter(h=>h.doc.bill===parent).length;
  if(backing<(version==="breadth"?5:2))return;
  if(version==="value"&&!quantities(query).size)return;
  if(version==="compare"&&!/\b(or|instead|versus|vs|rather|compare|but)\b/i.test(query))return;
  const sep=version==="sentences"?/[?!;:]+|\.(?:\s+|$)/:
    version==="disjunction"?/[?!;:]+|\.(?:\s+|$)|\s+(?:or|but|versus|vs\.?)\s+/i:
    /[?!;:]+|\.(?:\s+|$)|,(?=\s)|\s+(?:and|or|but|versus|vs\.?|whereas|then|while)\s+/i;
  const parts=query.split(sep).map(t=>t.trim()).filter(t=>new Set(split(t)).size>=2);
  if(parts.length<2)return;
  const n=version==="stable"?4:2;
  const candidates=hits.slice(0,40);
  const before=candidates.map(h=>h.score);
  const requests=[];
  for(const part of parts.slice(0,3)) {
    const rows=rank(part,true).slice(0,12);
    if(!rows.length || !rows[0].supported || !(rows[0].score>0))continue;
    const votes=new Map();
    for(const [i,r]of rows.entries()){
      if(!r.supported)continue;
      votes.set(r.key,r.score/rows[0].score/Math.sqrt(1+i));
    }
    if(version==="missing"&&candidates.slice(0,5).some(h=>(votes.get(h.key)||0)>=.7))continue;
    requests.push(votes);
  }
  if(!requests.length)return;
  const ranked=candidates.slice(n).map(h=>{
    const weights=requests.map(v=>v.get(h.key)||0);
    let best=Math.max(...weights);
    if(version==="same" && h.doc.bill!==candidates[0].doc.bill)best=0;
    if(best<1||h.doc.bill!==parent||h.doc.type!=="section")best=0;
    if(version==="link"&&!h.alternate?.length)best=0;
    if(version==="combine")best=Math.min(...weights);
    return {h,score:h.score+before[0]*best*weight};
  });
  ranked.sort((a,b)=>b.score-a.score);
  for(const [i,{h}]of ranked.entries()){
    hits[n+i]=h;
    h.score=before[n+i];
  }
}

function paymentSpeaker(raw) {
  if(raw.length>150||/[§"“”]/.test(raw))return;
  const q=raw.toLowerCase().replace(/[\u2010-\u2015-]/g," ");
  if (/\b(fine|penalty|penalties|tax|taxes|irs|damages|refund|loan|interest|deducted|owe back|pay (?:it |them |him |her |us )?back|repay|pay stub|behind on)\b/.test(q))return;
  const job=/\b(workers?|employees?|staff|contractors?|trainees?|labor|jobs?|hours?|shift|salary|wages?|paychecks?|hourly|overtime|compensation)\b/.test(q);
  const earned=/\b(earn(?:ing|s)?|(?:i|we) (?:still |to |will |can )?(?:get |be )?paid|pay me|salary|wages?|paychecks?|overtime|raises?|my pay|back pay|minimum pay|take home|compensation)\b/.test(q);
  const received=/\b(get|be|are|being|still) paid\b/.test(q);
  if(/\b(reimburs(?:ed|ement)|fee schedule|provider rate)\b/.test(q)||received&&!earned&&!job)return "provider";
  if(earned || job&&/\b(pay|paid|make|earn|making)\b/.test(q))return "income";
  if (/\b(insurance|medicare|government|state|company|employer|plan|insurer) (?:pay|still pay|have to pay)\b/.test(q))return;
  if(/\b(co ?pays?|co ?payments?|deductibles?|out of pocket|how much|what (?:will|would|do|does|should)|what price|prices?|costs?|fees?|fare|tuition|rent|charges?|charge me|charge us|owe|free of charge|afford|(?:we|i|households?|parents?|customers?|families|patients?) (?:have to |need to |will |would |actually )?pay)\b/.test(q)
     && /\b(costs?|pay|co ?pays?|co ?payments?|deductibles?|out of pocket|prices?|charges?|fees?|fare|tuition|rent|owe|afford|how much for)\b/.test(q))return "cost";
}

function roleFeature(role,value){
  const title=value.toLowerCase().replace(/[\u2010-\u2015-]/g," ");
  if(role==="provider"){
    if(/\b(provider payments?|reimbursement|payment rates?|rate (?:for|setting)|fee schedule|paid to (?:the |a )?provider)\b/.test(title))return 1;
    if(/\b(payment|rates?|participating providers?)\b/.test(title))return .46;
    return 0;
  }
  if(role==="income"){
    if(/\b(wages?|salar(?:y|ies)|paychecks?|overtime|back pay|compensation|pay|minimum pay|pay rate|paid leave)\b/.test(title))return 1;
    return /\b(earnings|hourly|parity pay|workers? (?:pay|compensation)|employees? pay|take home)\b/.test(title)?.6:0;
  }
  if(/\b(copay(?:ment)?s?|out of pocket|cost sharing|deductibles?|patient (?:share|bill|charge)s?|premiums?|coinsurance|consumer fees?|family (?:share|contribution)|user fees?|rent paid)\b/.test(title))return 1;
  if(/\b((?:families|parents?|patients?|households?|consumers?|customers?|tenants?) (?:shall |may |would |must |will |to )?(?:pay|owe)|charge(?:d|s)? (?:to |for )?(?:a |the )?(?:consumer|family|parent|customer|tenant|patient)|no charge|free of charge|total price|no cost|cost to (?:a |the )?(?:household|family|consumer|patient))\b/.test(title))return .91;
  if(/\b(charges?|fees?|tuition|fare|prices?|rent|billing|refunds?)\b/.test(title))return .51;
  return 0;
}


const payments=new Map();
function prioritizePayer(query,words,hits,mode,strength) {
  if(hits.length<2||words.length<2)return;
  const role=paymentSpeaker(query);
  if(!role || mode==="cost"&&role!=="cost")return;
  if(role==="cost"&&/\b(between|vs|versus|compare|comparison|compared|than|higher|lower|difference|differences)\b/i.test(query))return;
  const leader=hits[0];
  if(leader.doc.type!=="section"||!leader.doc.bill)return;
  const owner=leader.doc.bill;
  const pool=hits.slice(0,16);
  if(pool.slice(0,5).filter(h=>h.doc.bill===owner).length<2)return;
  if(mode==="expressive"&&role==="cost"&&words.length>3&&!/\b(i|me|we|my|our|us|you|your|how much)\b/i.test(query))return;
  const before=pool.map(h=>h.score);
  const direct=/\b(what|how much|why|i|we|my|me|you|family|our|workers?|employees?)\b/i.test(query);
  const protectedHead=leader.heading>=2 || (mode==="discount"&&words.length>4);
  const ranked=pool.map((h,i)=>{
    let score=before[i];
    if(i===0&&protectedHead)score+=before[0];
    if(h.doc.type==="section"&&h.doc.bill===owner&&!h.doc.structure){
      const name=h.key+"|"+role;
      if(!payments.has(name)) payments.set(name,[roleFeature(role,h.doc.title),roleFeature(role,h.doc.body)]);
      const [t,b]=payments.get(name);
      const body=mode==="anchor"?0:mode==="direction"&&!direct?.12:.39;
      const bonus=Math.max(t,b*body);
      score+=strength*bonus*before[0];
    }
    return {h,score};
  });
  ranked.sort((a,b)=>b.score-a.score);
  for(const [i,{h}] of ranked.entries()){
    hits[i]=h;
    h.score=before[i];
  }
}

function formulaView(raw,body,terms){
  if(!/\b(how much|what price|what (?:is|would|does|will)|what's|costs?|price|payment|copay)\b/i.test(raw))return "";
  const amount=/(?:^|\s)\(([a-z])\)\s+(?:the )?(?:[a-z-]+ ){0,3}(?:amount|calculation|formula|rate|copay(?:ment)?|monthly payment|maximum charge)s?[.]\s/gi;
  let score=0,found="";
  for(const m of body.matchAll(amount)){
    const start=m.index+m[0].indexOf("(");
    const boundary=new RegExp("\\s\\("+(m[1]===m[1].toLowerCase()?"[a-z]":"[A-Z]")+"\\)\\s+(?=[A-Z][a-z])","g");
    boundary.lastIndex=m.index+m[0].length;
    const stop=boundary.exec(body)?.index??body.length;
    if(stop-start>560||stop-start<85)continue;
    const text=body.slice(start,stop).trim();
    if(!/[.?!)]$/.test(text)||!/(?:\$\d|[0-9] percent|\b(?:multiplied|divided) by\b|\b(?:lesser|greater|sum) of\b|\bapplicable percentage\b)/i.test(text))continue;
    const active=new Set(split(text).filter(t=>terms.has(t)));
    const weight=Array.from(active).reduce((v,t)=>v+1+Math.sqrt(importance(t)),0);
    if(active.size<2||weight<=score)continue;
    score=weight;
    found=(start?"…":"")+text+(stop<body.length?"…":"");
  }
  return found;
}

function selectExcerpt(body,doc,terms,excerpt,visible,method,raw){
  const amount=doc.type==="section"?formulaView(raw,body,terms):"";
  if(amount)return amount;
  const enhanced=clauseView(body,doc,terms,"limit",excerpt,visible);
  const shown=enhanced||visible;
  if(doc.type!=="section" || terms.size<2 || body.length<215)return enhanced;
  const instruction=/(?:\b(?:is|are|be) (?:further )?amended\b|\b(?:is|are) (?:inserted|struck|repealed)\b|\bas (?:added|amended) by\b|\b(?:struck language|new language|text to be inserted) marked\b|\bby (?:striking|inserting|adding at the end)\b)/i;
  const first=shown.slice(0,340).search(instruction);
  const lead=shown.slice(0,Math.max(0,first));
  const intro=first>=0&&!/\b(?:offer(?:s|ed)?|means|may|shall|must|includes?|does|do|are|excludes?|requires?|will|has|have|is)\b/i.test(lead);
  if(method==="intro"&&!intro)return enhanced;
  if(method!=="duel"&&shown.includes(" … "))return enhanced;
  const anchor=t=>new Set(split(t).filter(term=>terms.has(term)));
  const previous=anchor(shown);
  if(!intro&&previous.size===terms.size)return enhanced;
  const scoreWords=s=>Array.from(s).reduce((a,t)=>a+1+Math.sqrt(importance(t)),0);
  const prior=scoreWords(previous);
  const cuts=[0];
  for(const m of body.matchAll(/(?:\s+(?=\((?:[a-zA-Z]|[ivxl]{2,6}|\d{1,3})(?:-\d+)?\)\s+)|[.;?!]["'”’)]*\s+(?=[A-Z“"(]))/g)){
    const pos=m.index+m[0].length;
    if(pos-cuts.at(-1)<12||/(?:\b[A-Z]|\b(?:No|Sec|Pub|Stat))\.$/.test(body.slice(Math.max(0,pos-12),pos).trim()))continue;
    cuts.push(pos);
  }
  cuts.push(body.length);
  let changed=null;
  const bits=[];
  for(let i=1;i<cuts.length;i++){
    const text=body.slice(cuts[i-1],cuts[i]).trim();
    const title=text.match(/^\([a-z](?:-\d+)?\)\s+[A-Z].{1,86}?[.](?:\s|$)/)?.[0]||"";
    const heading=title?scoreWords(anchor(title)):0;
    bits.push({tokens:anchor(text),heading,lead:!!title,opening:instruction.test(text),
      verb:/\b(?:may|shall|must|requires?|prohibited|entitled|includes?|means|eligible|only if|unless)\b/i.test(text)});
  }
  for(let i=0;i<bits.length;i++){
    const from=cuts[i],termsFound=new Set();
    let headed=0,verb=false;
    for(let j=i;j<Math.min(i+5,bits.length);j++){
      const to=cuts[j+1],size=to-from;
      if(size>465||bits[j].opening||j>i&&bits[j].lead)break;
      bits[j].tokens.forEach(t=>termsFound.add(t));
      headed=Math.max(headed,bits[j].heading);
      verb||=bits[j].verb;
      if(size<72||!termsFound.size)continue;
      const recall=scoreWords(termsFound);
      const section=bits[i].lead?1:0;
      const role=method==="verb"||intro;
      const emphasized=method==="clause"||intro;
      let score=(recall+.82*headed+(emphasized?1.4:.55)*section+(role&&verb?1.6:0)+
        Math.min(195,size)/170)/Math.sqrt(.7+size/740);
      if(/^(?:and |or |but |which |nor |including )/i.test(body.slice(from)))score*=.75;
      if(!changed||score>changed.score)changed={score,recall,from,to,heading:headed,n:termsFound.size,verb};
    }
  }
  if(!changed)return enhanced;
  const {from,to,recall,heading,n,verb}=changed;
  if(!intro&&(n<2||n<=previous.size || recall<prior+1.6))return enhanced;
  if(intro&&(!verb&&!heading || recall<prior*.68 && n<2))return enhanced;
  const part=(l,r)=>(l?"…":"")+body.slice(l,r).trim()+(r<body.length?"…":"");
  if(!intro&&(method==="preserve"||method==="duel")){
    if(shown.includes(" … "))return enhanced;
    const source=shown.replace(/^…|…$/g,"").trim();
    const l=body.indexOf(source),r=l+source.length;
    if(l<0)return enhanced;
    if(Math.max(r,to)-Math.min(l,from)<=560)return part(Math.min(l,from),Math.max(r,to));
    if((to<=l||from>=r)&&to-from+r-l<550){
      const [a,b,c,d]=from<l?[from,to,l,r]:[l,r,from,to];
      return part(a,b).replace(/…$/,"")+" … "+part(c,d).replace(/^…/,"");
    }
    if(method==="preserve")return enhanced;
  }
  return part(from,to);
}

function compressedOptions(query,spec){
  if(query.split(/\s+/).length<8||/[§"“”]|\bsect?(?:ion)?\.?\s*\d/i.test(query))return [];
  const raw=new Map();
  for(const word of tokenize(query)){
    const key=canonical(word);
    if(key&&!raw.has(key))raw.set(key,word);
  }
  if(raw.size<6||raw.size>30)return [];
  const rows=[...raw].map(([key,value],i)=>({key,value,i,weight:importance(key),n:links.get(key)?.length||0,peers:[],keep:/\d/.test(key)}));
  const n=rows.length;
  const make=chosen=>rows.filter(r=>chosen.has(r)||r.keep).map(r=>r.value).join(" ");
  const values=[];
  if(spec==="thirds"||spec==="alternate"){
    const step=spec==="thirds"?3:2;
    const sorted=rows.slice().sort((a,b)=>b.weight-a.weight);
    for(let j=0;j<step;j++){
      const subset=new Set(sorted.filter((r,i)=>i%step!==j));
      values.push(make(subset));
    }
  }else{
    const counts=new Map();
    for(const row of rows)for(const doc of links.get(row.key)||[]){
      if(doc.type==="card"||doc.type==="place")continue;
      const others=counts.get(doc)||[];
      others.push(row);
      counts.set(doc,others);
    }
    const pairs=new Map();
    for(const group of counts.values())for(let i=0;i<group.length;i++){
      const a=group[i];
      for(const b of group.slice(i+1)){
        const key=a.i*n+b.i;
        const pair=pairs.get(key)||{a,b,count:0};
        pair.count++;
        pairs.set(key,pair);
      }
    }
    const edges=[...pairs.values()];
    for(const edge of edges){
      const {a,b,count}=edge;
      const joint=Math.log1p(count*records.length/((a.n+1)*(b.n+1)));
      const score=joint*Math.sqrt((a.weight+.5)*(b.weight+.5))*(b.i===a.i+1?1.25:1);
      edge.score=score;
      a.peers.push([b,score]);b.peers.push([a,score]);
    }
    const limit=Math.max(4,Math.min(8,Math.ceil(.62*n)));
    for(const r of rows){
      r.peers.sort((a,b)=>b[1]-a[1]);
      r.topic=r.peers.slice(0,4).reduce((v,p,i)=>v+p[1]/Math.sqrt(i+1),0);
    }
    if(spec!=="pairs")values.push(make(new Set(rows.slice().sort((a,b)=>b.topic-a.topic).slice(0,limit))));
    if(spec==="pairs"||spec==="focus"){
      const used=new Set();
      for(const {a,b}of edges.sort((a,b)=>b.score-a.score)){
        if(used.has(a)||used.has(b))continue;
        used.add(a);used.add(b);
        const chosen=new Set([a,b]);
        for(const [row]of a.peers.concat(b.peers).sort((s,t)=>t[1]-s[1])){
          chosen.add(row);if(chosen.size>=limit)break;
        }
        if(chosen.size<3)continue;
        values.push(make(chosen));
        if(values.length>=2)break;
      }
    }
  }
  return [...new Set(values)].filter(s=>split(s).length<n);
}
function testOptions(query,hits,spec,mode,weight){
  if(hits.length<6)return;
  const group=doc=>doc.bill||doc.id;
  const bills=new Set(hits.slice(0,4).map(h=>group(h.doc)));
  const fifth=group(hits[4].doc);
  if(!bills.has(fifth))return;
  if(bills.size<3)return;


  const choices=compressedOptions(query,spec);
  const votes=[];
  for(const q of choices){
    const head=rank(q,true).slice(0,10);
    if(!head.length||!head[0].supported||head[0].score<=0)continue;
    const map=new Map();
    for(const [i,h]of head.entries())if(h.supported)map.set(h.key,h.score/head[0].score/Math.sqrt(1+i));
    votes.push(map);
  }
  if(!votes.length)return;
  const high=hits[0].score||1;
  const first=mode==="promote"?0:mode==="choose"?4:2;
  const rows=hits.slice(first,mode==="promote"?5:45);
  const scores=rows.map(h=>h.score);
  const result=rows.map((h,i)=>{
    const signals=votes.map(group=>group.get(h.key)||0);
    const avg=signals.reduce((a,b)=>a+b,0)/votes.length;
    const hits=signals.filter(s=>s===1).length;
    const chance=mode==="promote"?hits>=Math.min(2,votes.length):avg>=.45;
    return {h,order:i,bid:h.score+(chance?high*weight*avg:0)};
  }).sort((a,b)=>b.bid-a.bid||a.order-b.order);
  if(mode==="promote"&&result[0].order>0){
    hits.unshift(...hits.splice(result[0].order,1));
  }else if(mode==="choose"){
    const best=result[0];
    if(best.order===0||best.h.score<.24*high||best.h.score<scores[0]*.56)return;


    hits.splice(4,0,...hits.splice(4+best.order,1));
  }else if(mode==="gain"){
    hits.splice(2,rows.length,...result.map(r=>r.h));
  }
  for(const [i,score]of scores.entries())hits[i+first].score=score;
}

  const rank = (query,nested=false,subject=null,extra=[]) => {
    const words = [...new Set(split(query).concat(extra))];
    if (!words.length) return [];
    const termSet = new Set(words);
    const pool=retrieve(words);
    const hits=subject?pool.filter(h=>h.doc.bill===subject):pool;
    if(!hits.length&&subject)return [];
    reorder(query,words,hits);
    while (hits.length && !hits[hits.length-1].score) hits.pop();
    const byId = new Map(hits.map(h=>[h.key,h]));
    const ceiling=hits[0]?.score || 1;
    const boost = (h, count) => {
      h.score += ceiling * (Math.min(3, count) * .17 + Math.min(.6, h.score / ceiling) * .58);
    };
    for (const p of guides) {
      const tokens=new Set(split(p.body));
      const count=words.filter(w=>tokens.has(w)).length;
      const h=byId.get(p.key);
      if (words.length<9 && h && count && (count>=2 || h.score>=.33*ceiling)) boost(h, count);
    }
    for (const key of cues.keys()) {
      const h = byId.get(key);
      const cue = h && cueFor(key, termSet);
      if (cue) boost(h, cue.count);
    }
    hits.sort((a,b)=>b.score-a.score);
    applyWeights(features(words,hits),hits,[2.338632,1.523617,1.270809,0.610114,-2.243686,-0.944526,0.417385,0.545431,0.751954,0.107498,0.636756,-0.008443,1.214513,0.977557,1.351922,0.665519,1.006727,0.955477,1.965552,0.381539,0.253913,0.35856,0.34028,0.358682,-0.603577,-0.036472,0.08161],"same",0.55);
    front(hits,words);
    compareQuantities(query,words,hits,"all",0.36);
    promoteCitations(hits,words,"specific",0.5);
    if(!nested)prioritizePayer(query,words,hits,"discount",0.39);
    otherSource(query,words,hits,"identical");
    if(!nested)byPart(query,words,hits,"breadth",0.62);
    if(!nested)testOptions(query,hits,"core","choose",0.5);
    if(!nested)reconsider(words,hits,"other",4,0.85,4);
    return hits.slice(0,110).map((hit,i)=>({key:hit.key,score:hit.score,
      focus:i<12 ? Object.assign((body,old)=>passage(body,termSet,old),{clauses:(body,excerpt,visible)=>selectExcerpt(body,hit.doc,termSet,excerpt,visible,"preserve",query)}) : null,
      evidence:!nested && i<12 ? evidence(hit.doc, termSet) : "", supported:words.length===1 || hit.h.queryTerms.length>=2}));
  };
function overlap(query,ranked) {
  const words=[...new Set(split(query))];
  let max=0;
  for(const h of ranked.slice(0,5)){
    const doc=byKey.get(h.key);
    if(!doc)continue;
    const f=profiles.get(h.key);
    const [body,head]=f||[new Set(split(doc.body)),new Set(split(doc.title))];
    max=Math.max(max,words.filter(w=>body.has(w)||head.has(w)).length);
  }
  return {n:words.length,max};
}

function originalFeatures(query,items,limit=5) {
  const raw=tokenize(query),q=split(query),words=Array.from(new Set(q));
  const wanted=new Set(words), exact=[...new Set(raw.filter(t=>canonical(t)))];
  const weight=t=>1+importance(t);
  const sum=terms=>terms.reduce((a,t)=>a+weight(t),0);
  const total=sum(words)||1,n=words.length||1,high=items[0]?.score||1;
  const df=new Map(),sourceCount=new Map(),names=new Map();
  const nodes=items.slice(0,limit).map((hit,index)=>{
    const d=byKey.get(hit.key);
    const head=split(d.title),body=split(d.body),hints=split(d.hints),except=split(conditions[d.id]||"");
    const entry=[head,body,hints,except,...(d.accounts||[])];
    const [a,b,c,e]=entry.slice(0,4).map(tokens=>new Set(tokens));
    const derived=new Set([...(d.accounts||[])].flat());
    const claim=t=>a.has(t)||b.has(t),label=t=>c.has(t)||e.has(t)||derived.has(t);
    const any=t=>claim(t)||label(t);
    const matched=words.filter(any),actual=words.filter(claim);
    for(const t of matched)df.set(t,(df.get(t)||0)+1);
    for(const t of actual)sourceCount.set(t,(sourceCount.get(t)||0)+1);
    if(d.bill)names.set(d.bill,(names.get(d.bill)||0)+1);
    return {hit,index,d,head,body,hints,except,a,b,c,e,derived,entry,claim,label,matched,actual};
  });
  function windows(tokens,width) {
    let best=0,count=0,last=-1,pair=0,previous=0,unique=new Map();
    const entries=[];
    for(let i=0;i<tokens.length;i++){
      const t=tokens[i];
      if(!wanted.has(t))continue;
      if(last>=0&&i-last<=width&&tokens[last]!==t){
        pair=Math.max(pair,(weight(t)+weight(tokens[last]))/Math.sqrt(i-last));
        if(i-last===1&&words.indexOf(t)===words.indexOf(tokens[last])+1)previous+=1;
      }
      last=i;
      entries.push([i,t]);
      if(!unique.has(t))count+=weight(t);
      unique.set(t,i);
      while(entries.length&&i-entries[0][0]>=width){
        const [j,w]=entries.shift();
        if(unique.get(w)===j){unique.delete(w);count-=weight(w);}
      }
      best=Math.max(best,count);
    }
    return [best/total,pair/total,Math.min(n,previous)/n];
  }
  const result=[];
  for(const node of nodes){
    const {hit,index,d,head,body,hints,except,a,b,c,e,derived,entry,claim,label,matched,actual}=node;
    const covered=f=>sum(words.filter(f))/total;
    const normalized=x=>Math.log(1+x)/6;
    const parent=ownerSets.get(d.bill)||new Set();
    const support=d.type==="section"&&/\b(findings|definition[s]?|conforming|effective date|regulations|rulemaking|reports?|schedule|administration|appropriations|severability|technical)\b/i.test(d.title);
    const category=[hit.score/high,1/(index+1),index===0?1:0,Number(hit.supported),
      Number(d.type==="section"),Number(d.type==="bill"&&!bills.has(d.bill)),Number(d.type==="page"),
      Number(d.type==="card"),Number(support),Number(d.structure),(names.get(d.bill)||0)/nodes.length,
      normalized(a.size),normalized(b.size),normalized(c.size),normalized(derived.size),normalized(body.length),
      Number(a.size<3),Number(body.length<64),Number(body.length>800),Number(c.size===0)];
    const headings=covered(t=>a.has(t));
    const rawBody=new Set(tokenize(d.title+" "+d.body));
    const selected=words.filter(label);
    const values=[headings,headings*Math.sqrt(7/(3+a.size)),covered(t=>b.has(t)),sum(actual)/total,
      covered(t=>c.has(t)),covered(t=>e.has(t)),covered(t=>derived.has(t)),
      sum(selected)/total,sum(matched)/total,covered(t=>claim(t)&&label(t)),
      covered(t=>parent.has(t)),covered(t=>parent.has(t)&&claim(t)),
      actual.length/n,selected.length/n,matched.length/n,exact.filter(t=>rawBody.has(t)).length/(exact.length||1),
      ...[actual,matched].flatMap((set,i)=>{
        const freq=i?df:sourceCount;
        return [set.reduce((s,t)=>s+weight(t)/freq.get(t),0)/total,
          Math.max(0,...set.map(t=>weight(t)/total)),set.filter(t=>freq.get(t)===1).length/n,
          set.filter(t=>freq.get(t)>2).length/n];
      })];
    const phrases=[0,0,0,0,0,0,0];
    const def=Math.min(1,Math.sqrt(30/(10+hints.length)));
    for(const [i,list] of entry.slice(2).entries()){
      const bag=new Set(list),matches=words.filter(t=>bag.has(t));
      const fit=sum(matches)/total, scale=Math.sqrt(20/(12+list.length));
      phrases[0]=Math.max(phrases[0],fit*scale);
      phrases[1]=Math.max(phrases[1],fit);
      phrases[2]=Math.max(phrases[2],sum(matches.filter(claim))/total*scale);
      phrases[3]=Math.max(phrases[3],matches.length*2/(n+bag.size));
      if(i>1)phrases[4]=Math.max(phrases[4],fit*scale);
      if(matches.length>=2)phrases[5]+=.16;
      if(!i)phrases[6]=fit*def;
    }
    const located=[0,0,0,0];
    for(const span of d.body.split(/\n+|[.?!;]\s+/)){
      const list=split(span),block=new Set(list);
      const terms=words.filter(t=>block.has(t));
      const magnitude=sum(terms)/total*Math.sqrt(48/(26+list.length));
      const requests=/\b(may|shall|must|prohibit\w*|requir\w*|entitled|eligible|except|unless|allow\w*|guarantee\w*)\b/i.test(span);
      located[0]=Math.max(located[0],magnitude);
      located[1]=Math.max(located[1],requests?magnitude:0);
      located[2]=Math.max(located[2],sum(terms.filter(label))/total);
      located[3]=Math.max(located[3],sum(terms.filter(t=>sourceCount.get(t)===1))/total);
    }
    const near=windows(body,10),far=windows(body,55),terms=windows(hints,12);
    const shape=[...phrases,...located,...near,...far,...terms];
    const alternative=[...values.slice(0,10),phrases[0],located[1],near[0],far[0]].map(x=>x*Number(d.type==="bill"));
    const features=[...category,...values,...shape,...alternative];
    result.push([d.id,features]);
  }
  return result;
}

const rulesForChoice=[[0,0.9999799,[0,0.8412806,-0.104437,-0.016224],[40,0.0842951,0.002619,0.159285]],[0,0.9999799,[40,0.1077888,-0.104302,-0.013466],[62,0.0702302,0.006898,0.128318]],[0,0.9665171,[27,0.3331951,-0.116597,-0.026841],[42,0.05,0.059448,0.146776]],[0,0.8412806,[27,0.3331951,-0.116632,-0.041648],[40,0.0990975,-0.036152,0.068443]],[40,0.0914341,[27,0.3097292,-0.138347,-0.05367],[47,0.3484845,-0.014511,0.066464]],[0,0.8412806,[27,0.3331951,-0.10519,-0.029725],[14,0.4862345,0.063598,-0.007157]],[40,0.0914341,[27,0.3097292,-0.131611,-0.045658],[47,0.472222,0.006107,0.088535]],[33,0.3484845,[51,0.2342109,-0.109127,-0.03771],[40,0.0990975,-0.036349,0.039606]],[33,0.3484845,[51,0.2342109,-0.10286,-0.033751],[47,0.472222,0.002019,0.07194]],[47,0.3484845,[40,0.1077888,-0.074394,-0.00799],[1,0.2125,-0.04904,0.044723]],[27,0.3097292,[51,0.2342109,-0.110335,-0.019172],[13,0.46715,0.041376,-0.012762]],[40,0.0914341,[27,0.3097292,-0.115592,-0.03119],[15,0.781038,0.053644,-0.004816]],[47,0.381818,[40,0.0990975,-0.066246,-0.004019],[15,0.6317675,0.095839,0.023419]],[33,0.3484845,[37,0.1031066,-0.106846,-0.032943],[13,0.45672,0.042581,-0.007903]],[33,0.472222,[31,0.2844111,-0.012181,-0.08024],[30,0.193014,-0.056373,0.034622]],[26,0.4579286,[40,0.065321,-0.090992,-0.005056],[21,0.0899874,0.070026,-0.011759]],[27,0.2865127,[14,0.511297,-0.089512,0.034433],[63,0.0454545,-0.009537,0.031952]],[47,0.3484845,[51,0.2149102,-0.053138,0.007813],[12,0.6991515,0.045953,-0.001314]],[61,0.2600596,[13,0.46715,-0.001863,-0.058402],[47,0.472222,0.004536,0.062025]],[40,0.0914341,[37,0.1576967,-0.051147,0.077418],[12,0.7800975,0.02805,-0.017414]],[27,0.2865127,[58,0.2035382,-0.131322,-0.02532],[15,0.6317675,0.061326,0.000172]],[26,0.4579286,[40,0.065321,-0.077772,-0.004254],[50,0.4301148,0.012346,0.082521]],[61,0.2600596,[1,0.1517857,-0.097001,-0.012953],[36,0.0643047,-0.012198,0.034053]],[13,0.46715,[12,0.848987,0.031726,-0.040635],[58,0.3955011,-0.037989,0.040035]],[28,0.3176302,[36,0.0734201,-0.114392,-0.000178],[15,0.6317675,0.054151,-0.002406]],[47,0.472222,[28,0.3176302,-0.090397,-0.00505],[15,0.8771395,0.061811,-0.043648]],[63,0.0454545,[13,0.3829265,0.053731,-0.022863],[36,0.0734201,-0.018289,0.053922]],[47,0.3484845,[36,0.0411336,-0.068815,-0.003729],[10,0.1875,-0.07571,0.021554]],[27,0.2865127,[14,0.511297,-0.071355,0.047778],[13,0.46715,0.020924,-0.010286]],[51,0.2566867,[10,0.4375,-0.058837,0.000524],[39,0.190909,0.154199,0.013778]],[26,0.4579286,[31,0.196668,0.008848,-0.03156],[21,0.0899874,0.049922,-0.024425]],[61,0.2600596,[1,0.1517857,-0.085677,-0.011091],[48,0.2018173,-0.018205,0.024956]],[51,0.2566867,[10,0.1875,-0.085309,-0.004387],[40,0.0990975,-0.038281,0.033503]],[63,0.0954545,[15,0.8546295,0.008056,-0.034778],[25,0.2264075,0.044272,-0.027282]],[28,0.3176302,[61,0.2179837,-0.114615,-0.006321],[12,0.6778725,0.024648,-0.008092]],[13,0.46715,[12,0.848987,0.023811,-0.034545],[58,0.3955011,-0.030382,0.035104]],[40,0.065321,[14,0.511297,-0.080444,0.070158],[14,0.4950145,0.013849,-0.01921]],[51,0.2566867,[26,0.0797209,-0.079619,-0.00329],[39,0.190909,0.13553,0.010829]],[33,0.472222,[31,0.2844111,0.003357,-0.074362],[30,0.193014,-0.064821,0.021121]],[36,0.0486024,[26,0.27972,-0.068624,0.011903],[39,0.2153845,0.052885,-0.002065]]];
function scoredChoice(f,weights){
  let sum=0.55*f.reduce((v,x,i)=>v+weights[i]*x,0);
  for(const step of rulesForChoice){
    let t=step;
    while(Array.isArray(t))t=f[t[0]]<t[1]?t[2]:t[3];
    sum+=t;
  }
  return sum;
}

const panelWeights=[[1.130289,0.995284,0.228782,0,-0.166406,0.352879,0.654463,-0.302576,0.270361,-0.357614,0.253952,-0.092725,-0.946068,-1.281049,-0.572087,-1.15123,0.068836,0.459822,-0.262493,-0.063254,0.241616,0.290411,0.47763,0.497559,0.815091,0.690759,2.272114,1.370937,1.322697,0.545798,0.538556,-0.59406,0.012608,1.804678,1.076559,0.796786,0.359016,0.419422,-0.019216,-0.07347,1.046774,0.265704,0.475242,-0.062854,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.283776,0.342878,-0.012482,0.215447,0.269535,0.214233,1.690552,1.461899,1.636688,0.040657,0.960158,-0.802126,-0.395065,1.657756,1.224192,0.413306,0.283106,0.309809,-0.075399,-0.443498,1.205487,0.33971,0.517945,-0.114289,1.260657,0.689322,-0.003419,2.387016,1.317955,0.542055,0.699654,1.32859,0.125164,-0.022867,0.123045,0.672983,0.026413,0.024921,1.387296,0.074406,0.024921,1.060448,0.572056,0.776898,-0.043371,-0.045294,0.035472,0.035472,0.212244,0,0,0.212244,0.175123,0.072594,-0.026944,-0.047478,0.110876,0.120597],[0.569552,0.970641,-0.096055,0,0.385138,1.598549,1.903868,-1.147846,0.381347,-0.80234,0.867382,-0.412161,-1.213799,-2.633774,-0.946023,-1.168551,0.005454,0.287651,-0.125548,-0.060474,0.293762,0.538501,0.070122,0.66193,-0.363007,0.623105,1.916804,0.951783,1.638328,-0.024623,1.731914,-1.606996,-0.717654,2.546711,1.250638,1.165621,0.48105,1.032259,-0.660718,-0.207187,1.784471,0.882495,0.712247,-1.043242,0.390652,-0.363939,-0.58981,3.709008,0.742932,0.157643,0.342498,2.366475,-0.013968,-1.209316,-0.095008,0.437849,-0.54976,0.331809,2.832885,-0.158142,0.331809,1.772635,0.716709,1.228418,-0.217876,-0.230091,-0.33726,-0.33726,0.227371,0,0,0.227371,0.116319,-0.226207,-0.285171,-0.211806,-0.034042,-0.033007]];
function preferWinner(query,items) {
  if(items.length<5||/[§"“”]|\bsec(?:tion)?\.?\s*\d/i.test(query)||query.split(/\s+/).length<8)return;
  const terms=new Set(split(query));
  if(terms.size<3)return;
  const initial=query.trim().split(/\s+/).length<=14;
  const weights=panelWeights[2],margin=initial?1:0.6;
  const matches=originalFeatures(query,items,8);
  const scores=matches.slice(0,5).map(([,f])=>initial?
    f.reduce((v,x,i)=>v+weights[i]*x,0):scoredChoice(f,weights));
  const at=scores.indexOf(Math.max(...scores));
  if(at<=0||scores[at]-scores[0]<margin)return matches;
  const gap=scores[at]-Math.max(...scores.filter((v,i)=>i!==at));
  if(gap<margin/2)return matches;
  const first=byKey.get(items[0].key),next=byKey.get(items[at].key);
  if(next.structure||next.type==="card"||next.type==="place")return;
  if(first.bill!==next.bill&&first.title.toLowerCase()===next.title.toLowerCase())return;
  if(first.type==="section"&&next.type==="section"&&first.bill===next.bill&&
     items[0].score>items[at].score&&cueFor(first.id,terms)?.count>=3&&
     !cueFor(next.id,terms)&&!headingPhrase(query,next,first))return;
  items.unshift(...items.splice(at,1));
}

function compareLeading(query,items,matches) {
  if(!matches||matches.length<5||items.length<5)return;
  const pool=matches.slice(0,5);
  if(pool[0][0]!==items[0].key)return;
  let index;
  for(const weights of panelWeights){
    const scores=pool.map(([,f])=>f.reduce((s,x,i)=>s+x*weights[i],0));
    const at=scores.indexOf(Math.max(...scores));
    if(at<=0||scores.lastIndexOf(scores[at])!==at||(index!==undefined&&index!==at))return;
    index=at;
  }
  const dest=items.slice(0,5).findIndex(h=>h.key===pool[index][0]);
  if(dest<1)return;
  const first=byKey.get(items[0].key),other=byKey.get(items[dest].key);
  if(!first||!other||other.structure||!["bill","section","page"].includes(other.type))return;
  if(first.bill!==other.bill&&first.title.toLowerCase()===other.title.toLowerCase())return;
  const words=new Set(split(query));
  if(other.type!=="bill"&&!split(other.title).some(t=>words.has(t)))return;
  items.unshift(...items.splice(dest,1));
}

const phraseKeys = data.searchHybrid.aspects.keys;
let lookupTable;
function phraseIndex(){
  if(lookupTable)return lookupTable;
  const terms = data.searchHybrid.aspects.rows ? data.searchHybrid.aspects.rows.split("\n").map(row =>
    row.split("|").map(group => group ? group.split(",") : [])) : [];
  const map=Object.create(null);
  for(let i=0;i<terms.length;i++)for(let j=0;j<2;j++){
    for(const p of terms[i][j])(map["$"+p]??=[]).push(2*i+j);
  }
  return lookupTable=map;
}
function settleFifth(query,items){
  if(items.length<6||query.length<18||query.length>560||/[§"“”]/.test(query))return;
  const terms=split(query),wanted=[...new Set(terms)];
  if(wanted.length<3)return;
  const prior=items[4];
  if(wanted.length<=36)findDetails(query,items,terms,wanted);
  if(items[4]===prior&&wanted.length>=4&&query.length>=21)addAlternative(items,wanted);
}

function addAlternative(items,words){
  const group=items.slice(0,5).map(h=>byKey.get(h.key));
  const owner=group[0]?.bill;
  if(!owner||!group.every(d=>d?.bill===owner&&["bill","section"].includes(d.type)))return;
  function match(d){
    const [a,b]=profiles.get(d.id)||[new Set(split(d.body)),new Set(split(d.title))];
    return words.filter(t=>a.has(t)||b.has(t));
  }
  const before=new Set(group.slice(0,4).flatMap(match));
  if(match(group[4]).some(t=>!before.has(t)))return;
  let best=-Infinity,position=-1;
  for(let i=5;i<Math.min(16,items.length);i++){
    const hit=items[i],doc=byKey.get(hit.key);
    if(!doc?.bill||doc.bill===owner||!hit.supported||doc.structure)continue;
    if(doc.type!=="section"&&doc.type!=="bill")continue;
    const direct=match(doc);
    if(direct.length<2)continue;
    const added=direct.filter(t=>!before.has(t));
    if(!added.length)continue;
    const heading=split(doc.title).some(t=>added.includes(t));
    if(!heading&&(added.length<2||direct.length<4))continue;
    const value=hit.score*(heading?1.25:1);
    if(value>best){best=value;position=i;}
  }
  if(position>4)items.splice(4,0,...items.splice(position,1));
}

function findDetails(query,items,words,wanted){
  const fifth=byKey.get(items[4].key);
  if(!fifth||fifth.type!=="section")return;
  const top=items.slice(0,4).map(h=>byKey.get(h.key));
  if(!top.some(d=>d?.bill===fifth.bill))return;
  const strict=query.trim().split(/\s+/).length>14;
  const phrases=phraseIndex(),matches=new Map();
  for(let i=0;i<words.length;i++)for(let j=1;j<=Math.min(3,words.length-i);j++){
    const parts=words.slice(i,i+j),places=phrases["$"+parts.join(" ")];
    if(!places)continue;
    for(const code of places){
      const id=code>>1,side=code&1,seen=matches.get(id)||[new Set(),new Set()];
      for(const word of parts)seen[side].add(word);
      matches.set(id,seen);
    }
  }
  const index=new Map(items.map((h,i)=>[h.key,i]));
  const offers=[];
  for(const [id,[left,right]]of matches){
    if(!left.size||!right.size)continue;
    const both=[...new Set([...left,...right])];
    if(both.length<2)continue;
    const key=phraseKeys[id],d=byKey.get(key);
    if(!d||d.structure||!["section","bill","page"].includes(d.type))continue;
    const pos=index.get(key)??items.length;
    if(pos<4)continue;
    const [body,head]=profiles.get(key)||[new Set(split(d.body)),new Set(split(d.title))];
    const direct=wanted.filter(t=>body.has(t)||head.has(t));
    const extra=direct.filter(t=>!both.includes(t));
    if(!direct.length||strict&&!extra.length)continue;
    if(pos>=items.length&&(!extra.length||d.type!=="section"))continue;
    const total=both.reduce((v,t)=>v+Math.min(5,importance(t)),0);
    const confirm=direct.reduce((v,t)=>v+Math.min(4,importance(t)),0);
    const merit=(total+.43*confirm+Math.min(3,extra.length*.6))/Math.pow(1+pos/12,.29);
    offers.push({key,pos,merit,direct});
  }
  offers.sort((a,b)=>b.merit-a.merit);
  const pick=offers[0];
  if(!pick||pick.pos===4||pick.merit<4.5||offers[1]?.merit>.9*pick.merit)return;
  if(strict){
    const f=profiles.get(fifth.id);
    if(f&&wanted.some(t=>!pick.direct.includes(t)&&(f[0].has(t)||f[1].has(t))&&top.every(d=>{
      const z=profiles.get(d.id);
      return z&&!z[0].has(t)&&!z[1].has(t);
    })))return;
  }
  const hit=pick.pos<items.length?items.splice(pick.pos,1)[0]:
    {key:pick.key,score:items[4].score,focus:null,evidence:"",supported:false};
  items.splice(4,0,hit);
  if(items.length>110)items.length=110;
}

function offerOverview(query,items,method,min,limit){
  if(items.length<6||query.length<24||query.length>560||/[§"“”]/.test(query))return;
  const terms=new Set(split(query));
  if(terms.size<4)return;
  const top=items.slice(0,5).map(h=>byKey.get(h.key));
  if(top.some(d=>!d)||top[0].type!=="section"||top[4].type!=="section")return;
  const owner=top[0].bill,foreign=top[4].bill;
  const same=top.filter(d=>d.bill===owner&&d.type==="section");
  if(!owner||same.length<min||top.some(d=>d.id===owner))return;
  const ix=items.findIndex(h=>h.key===owner);
  const parent=byKey.get(owner);
  if(!parent||parent.type!=="bill"||ix<5||ix>=limit||!items[ix].supported)return;
  if(method==="mixed"&&same.length===5)return;
  if(["different","other"].includes(method)&&owner===foreign)return;
  if(method==="other"&&top.slice(0,4).every(d=>d.bill!==foreign))return;
  if(method==="subject"){
    const text=new Set(split(parent.body));
    const newWord=Array.from(terms).some(t=>text.has(t)&&top.slice(0,4).every(d=>{
      const f=profiles.get(d.id);
      return f&&!f[0].has(t)&&!f[1].has(t);
    }));
    if(!newWord)return;
  }
  if(method==="interest"){
    if(top[1].bill===owner||!top.slice(3).every(d=>d.type==="section"))return;
    const first=items.slice(5,15).find(h=>{
      const d=byKey.get(h.key);
      return d?.bill===owner&&d.type==="section"&&!d.structure&&h.supported;
    });
    if(!first)return;
    const summary=items.splice(ix,1)[0];
    items.splice(items.indexOf(first),1);
    items.splice(3,0,first,summary);
    return;
  }
  items.splice(4,0,...items.splice(ix,1));
}

let topicIndex;
function bySubject(q,items,mode,limit,min){
  if(q.length<21||q.length>560||/[§"“”]/.test(q)||items.length<6)return;
  const words=split(q),unique=[...new Set(words)];
  if(unique.length<4||unique.length>35)return;
  if(!topicIndex){
    topicIndex=new Map();
    for(const [i,[id,anchor,terms]]of subjectIndex.entries()){
      for(const t of new Set(terms.map(s=>split(s).join(" ")))){
        if(t.length<3||!/^[a-z0-9 ]+$/.test(t))continue;
        const found=topicIndex.get(t)||[];
        found.push({id,anchor,i});
        topicIndex.set(t,found);
      }
    }
  }
  const bag=new Map();
  for(let n=0;n<words.length;n++){
    let parts=[];
    for(let i=n;i<Math.min(n+4,words.length);i++){
      parts.push(words[i]);
      const matches=topicIndex.get(parts.join(" "));
      if(!matches)continue;
      const score=parts.reduce((s,t)=>s+importance(t),0)/Math.sqrt(matches.length);
      for(const entry of matches){
        const set=bag.get(entry.id)||new Map();
        if(!set.has(entry.i)||set.get(entry.i).score<score){
          set.set(entry.i,{score,anchor:entry.anchor,words:parts.slice()});
        }
        bag.set(entry.id,set);
      }
    }
  }
  const offers=[];
  for(const [id,options]of bag){
    const found=new Set(),picks=[];
    let total=0;
    for(const row of [...options.values()].sort((a,b)=>b.score-a.score)){
      if(row.words.every(t=>found.has(t)))continue;
      row.words.forEach(t=>found.add(t));picks.push(row);total+=row.score;
    }
    if(picks.length>=min&&total>=limit)offers.push({id,total,picks,found});
  }
  if(!offers.length)return;
  offers.sort((a,b)=>b.total-a.total);
  const {id,total,picks,found}=offers[0];
  if(offers[1]?.total>.85*total)return;
  const same=h=>byKey.get(h.key)?.bill===id;
  const restriction="distinct";
  const missing=[...found].filter(t=>{
    const count=restriction==="unmatched"?3:restriction==="single"?4:5;
    return !items.slice(0,count).some(h=>{
      const f=profiles.get(h.key);
      if(!f)return split(byKey.get(h.key)?.body||"").includes(t);
      return restriction==="printed"?f[0].has(t)||f[1].has(t):f.some(set=>set.has(t));
    });
  });
  if(restriction==="double"&&found.size<2)return;
  if(restriction!=="double"&&!missing.length)return;
  if(["distinct","printed","unmatched"].includes(restriction)&&missing.length<2)return;
  if(restriction==="only"&&missing.length!==found.size)return;
  if(restriction==="pair"&&picks.filter(p=>p.words.some(t=>missing.includes(t))).length<2)return;
  const slots=mode==="bundle"&&(restriction!=="half"||missing.length>=2)?2:1,start=5-slots;
  if(items.slice(0,start).some(same))return;
  if(mode==="soft"&&(items[4].key.indexOf("#")<0||!items.slice(0,4).some(h=>byKey.get(h.key)?.bill===byKey.get(items[4].key)?.bill)))return;
  const anchors=[...new Set(picks.flatMap(v=>split(v.anchor)))].filter(t=>!found.has(t))
    .sort((a,b)=>importance(b)-importance(a)).slice(0,4);
  const extra=mode==="anchor"||mode==="bundle"||mode==="cue"?anchors:[];
  let candidates=mode==="group"?items.filter(same):rank(q,true,id,extra).filter(same);
  candidates=candidates.filter(h=>{
    const d=byKey.get(h.key);
    if(d?.type==="bill"&&!bills.has(id))return h.supported;
    if(d?.type!=="section"||d.structure||!h.supported)return false;
    const f=profiles.get(h.key);
    if(!f)return false;
    const remaining=unique.filter(t=>!found.has(t)&&f.some(set=>set.has(t)));
    return remaining.length>=1;
  });
  if(mode==="cue"||mode==="coverage"){
    const basis=mode==="cue"?anchors:unique.filter(t=>!found.has(t));
    const choose=candidates.slice(0,10).map((h,i)=>{
      const f=profiles.get(h.key);
      let merit=0;
      if(f)for(const t of basis){
        merit+=importance(t)*(f[1].has(t)?2:f[0].has(t)?1:f[2].has(t)?.65:0);
      }
      return {h,s:(1+merit)/Math.sqrt(1+i)};
    });
    candidates=choose.sort((a,b)=>b.s-a.s).map(row=>row.h);
  }
  const selected=candidates.slice(0,slots);
  if(selected.length<slots)return;
  for(const [i,h]of selected.entries()){
    const pos=items.findIndex(prev=>prev.key===h.key);
    if(pos>=0&&pos<start+i)continue;
    const link=pos>=0?items.splice(pos,1)[0]:{...h,focus:null,evidence:""};
    items.splice(start+i,0,link);
  }
  if(items.length>110)items.length=110;
}

function whichSection(query,items) {
  const first=byKey.get(items[0]?.key);
  if(!first?.bill||first.type!=="section"||items.length<2)return [];
  const eligible=items.slice(0,5).map((item,k)=>({pos:k,doc:byKey.get(item.key)}))
    .filter(({doc})=>doc?.type==="section"&&doc.bill===first.bill);
  if(eligible.length<2)return [];
  const seq=split(query),words=[...new Set(seq)],qset=new Set(words);
  if(words.length<3)return [];
  const weight=new Map(words.map(t=>[t,1+importance(t)]));
  const norm=words.reduce((n,t)=>n+weight.get(t),0);
  const adjacent=new Set();
  for(let i=1;i<seq.length;i++)if(seq[i]!==seq[i-1])adjacent.add(seq[i-1]+" "+seq[i]);
  const mass=(test)=>words.reduce((n,t)=>n+(test(t)?weight.get(t):0),0)/norm;
  for(const obj of eligible){
    const d=obj.doc,head=split(d.title),body=split(d.body);
    const tags=[split(d.hints),split(conditions[d.id]||""),...(d.accounts||[])];
    const title=new Set(head),literal=new Set(body),field=tags.map(x=>new Set(x));
    const claim=t=>title.has(t)||literal.has(t),label=t=>field.some(b=>b.has(t));
    const terms=new Map(words.map(t=>[t,{
      title:title.has(t),text:claim(t),tag:label(t),any:claim(t)||label(t),
      copies:field.reduce((n,f)=>n+Number(f.has(t)),0),
      n:0, early:0,action:false
    }]));
    const signed=new Set(),near=new Set(),reported=new Set();
    for(const [i,span] of [head,body,...tags].entries()){
      for(let j=0;j<span.length;j++){
        const t=span[j];
        if(!qset.has(t))continue;
        if(i===1){
          terms.get(t).n++;
          if(j<70)terms.get(t).early++;
        }
        for(let k=Math.max(0,j-7);k<j;k++){
          const w=span[k];
          if(t===w||!qset.has(w))continue;
          const pair=w+" "+t,rev=t+" "+w;
          if(!adjacent.has(pair)&&!adjacent.has(rev))continue;
          if(i<2){
            near.add(adjacent.has(pair)?pair:rev);
            if(k===j-1&&adjacent.has(pair))signed.add(pair);
          }else reported.add(adjacent.has(pair)?pair:rev);
        }
      }
    }
    const units=[];
    for(const segment of d.body.split(/\n+|[.?!;]\s+/)){
      const tokens=split(segment),ts=new Set(tokens.filter(t=>qset.has(t)));
      if(!ts.size)continue;
      const act=/\b(may|shall|must|entitled|allow\w*|prohibit\w*|requir\w*|except|unless)\b/i.test(segment);
      for(const t of ts){
        if(act)terms.get(t).action=true;
      }
      units.push({ts,act,size:tokens.length});
    }
    Object.assign(obj,{terms,units,signed,near,reported,body:body.length,head:title.size});
  }
  function one(x,y){
    const at=(test)=>mass(t=>test(x.terms.get(t),y.terms.get(t)));
    const term=[
      at(a=>a.text),at(a=>a.tag),at(a=>a.title),at(a=>a.action),at(a=>a.any),
      at(a=>a.tag&&a.text),at(a=>a.early),at(a=>a.n>1),at(a=>a.copies>1),
      at(a=>a.title)/Math.sqrt(1+x.head),Math.log(1+x.head)/4,Math.log(1+x.body)/8,
      +!!x.doc.structure
    ];
    const unique=[
      at((a,b)=>a.title&&!b.text),at((a,b)=>a.text&&!b.any),at((a,b)=>a.text&&!b.text&&b.tag),
      at((a,b)=>a.text&&a.tag&&!b.tag),at((a,b)=>a.tag&&!b.any),at((a,b)=>a.tag&&b.text&&!b.tag),
      at((a,b)=>a.text&&a.tag&&!b.text),at((a,b)=>a.tag&&a.copies>b.copies),
      at((a,b)=>a.n>1&&!b.n),at((a,b)=>a.early&&!b.n),at((a,b)=>a.n>=2*b.n&&b.n),
      at((a,b)=>a.action&&!b.text),at((a,b)=>a.action&&a.tag&&!b.action)
    ];
    const local=Array(4).fill(0);
    for(const {ts,act,size}of x.units){
      let available=0,different=0,shared=0;
      for(const t of ts){
        const w=weight.get(t)/norm;
        available+=w;
        if(!y.terms.get(t).text)different+=w;else shared+=w;
      }
      const coverage=available*Math.sqrt(36/(18+size));
      const values=[coverage,coverage*act,coverage*(different>0),
        coverage*(different>0&&shared>0)];
      for(let j=0;j<values.length;j++)local[j]=Math.max(local[j],values[j]);
    }
    const pairs=[];
    for(const name of ["signed","near","reported"]){
      const ref=x[name],limit=adjacent.size||1;
      pairs.push(ref.size/limit,[...ref].filter(t=>!y[name].has(t)).length/limit,
        [...ref].filter(t=>!y.near.has(t)&&!y.reported.has(t)).length/limit);
    }
    return [...term,...local.slice(0,2),...unique,...local.slice(2,4),...pairs];
  }
  const rows=[];
  for(const x of eligible){
    for(const y of eligible){
      if(x.pos>=y.pos)continue;
      const l=one(x,y),r=one(y,x);
      rows.push([x.pos,y.pos,l.map((a,i)=>a-r[i])]);
    }
  }
  return rows;
}
function headingPhrase(query,first,second){
  const words=split(query),pairs=new Set();
  for(let i=1;i<words.length;i++){
    if(/[a-z]/i.test(words[i-1])&&/[a-z]/i.test(words[i]))pairs.add(words[i-1]+' '+words[i]);
  }
  function matches(doc){
    const title=split(doc.title),seen=new Set();
    for(let i=1;i<title.length;i++){
      const key=title[i-1]+' '+title[i];
      if(pairs.has(key))seen.add(key);
    }
    return seen;
  }
  const kept=matches(second);
  return [...matches(first)].some(s=>!kept.has(s));
}
function leadByPair(query,items){
  if(items.length<2||query.length>350||/[§"“”\d]/.test(query))return;
  if(query.trim().split(/\s+/).length<=14)return;
  const first=byKey.get(items[0].key),second=byKey.get(items[1].key);
  if(first?.type!=="section"||!first.bill||second?.type!=="section")return;
  if(first.bill!==second.bill||second.structure||!items[1].supported)return;
  for(const part of query.matchAll(/\b[a-z]{4,}\b/ig)){
    const t=split(part[0])[0];
    if(t&&!links.has(t))return;
  }
  const pair=whichSection(query,items.slice(0,2))[0];
  if(!pair)return;
  const weights=[-0.217015,2.236823,0.404827,-0.158429,2.111959,-0.092151,2.527909,-0.269371,2.380306,0.241153,-0.25187,-2.067563,-0.566654,0.672305,0.125416,0.47579,0.890674,-1.10769,0.622115,1.618999,0.617825,-0.316551,1.388034,-0.109929,1.26666,-0.312494,0.034796,-0.385456,0.285187,0.304791,0.246334,0.246334,0.271969,-0.006382,-0.006382,0.477896,1.135583,1.135583,0.999818];
  const advantage=-pair[2].reduce((s,x,i)=>s+x*weights[i],0);
  if(!(advantage>.25)||!Number.isFinite(advantage))return;
  if(pair[2].length!==39)return;
  const individual=[0.524534,6.190839,1.393505,0.225621,3.843673];
  const check=-individual.reduce((s,w,i)=>s+pair[2][i]*w,0);
  if(!Number.isFinite(check)||!(check>0)||headingPhrase(query,first,second))return;
  items.unshift(...items.splice(1,1));
}

  const combined = withSpellings(rank,records,"both",split,stop);
  return q=>{
    const items=combined(q);
    const undecided=preferWinner(q,items);
    offerOverview(q,items,"other",2,12);
    bySubject(q,items,"bundle",2.5,1);
    settleFifth(q,items);
    compareLeading(q,items,undecided);
    leadByPair(q,items);
    Object.defineProperty(items,"overlap",{value:()=>overlap(q,items)});
    return items;
  };
}

    let loaded,task,problem;
    function step(){
      if(loaded)return true;
      if(problem)throw problem;
      task ||= lookup({docs, passages, MiniSearch: root.MiniSearch});
      try{
        const item=task.next();
        if(item.done){
          if(typeof item.value!=='function')throw Error('Search ranking unavailable');
          loaded=item.value;task=null;
        }
        return !!loaded;
      }catch(error){problem=error;task=null;throw error;}
    }
    return {exactName,step,rank(q){while(!step()){}return loaded(q);}};
  }
  root.SearchHybrid = { documents, sourcePassages, legalPassages, expand, fingerprint, keyOf, engine, setup, ordinary, cleanBody, norm, packAspects, rankingRecord };
})(typeof window === "undefined" ? globalThis : window);
