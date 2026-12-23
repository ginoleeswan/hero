-- Famous people nobody had written any friends or enemies down for (Robin, Kermit, Kratos, most of
-- Mortal Kombat and Westeros), and three rules that let the wrong people in.

-- They were filed under DC Comics, which put Pepe Le Pew in Batman's story.
update public.heroes set publisher = 'Looney Tunes'
where publisher = 'DC Comics' and ('Looney Tunes' = any(teams) or id = 'h_30254a62-1601-4ab7-8283-3b3bf55edef2');

-- w: where they are from. g: everybody in it is a friend of everybody else in it. v: everybody on
-- the left is an enemy of everybody on the right. Added to what is there, and safe to run again.
do $hand$
declare casts jsonb := '[
{"w":["NetherRealm Studios","Mortal Kombat"],"g":[["Liu Kang","Raiden","Kung Lao","Johnny Cage","Sonya Blade","Jax","Sub-Zero","Kitana","Nightwolf","Jade","Smoke"],["Shao Kahn","Shang Tsung","Goro","Baraka","Reptile","Sheeva","Reiko","Mileena","Kano"],["Quan Chi","Shinnok","Noob Saibot"],["Shang Tsung","Quan Chi"],["Kitana","Jade","Sindel"],["Cyrax","Smoke","Sub-Zero"],["Kabal","Sonya Blade","Jax"]],"v":[[["Liu Kang","Raiden","Kung Lao"],["Shang Tsung","Shao Kahn","Goro","Quan Chi","Shinnok","Baraka","Reptile"]],[["Scorpion"],["Sub-Zero","Quan Chi","Noob Saibot"]],[["Sub-Zero","Smoke"],["Noob Saibot","Quan Chi"]],[["Sonya Blade","Jax","Kabal"],["Kano"]],[["Johnny Cage"],["Goro","Shang Tsung","Reptile","Shinnok","Kano"]],[["Kitana","Jade"],["Mileena","Shao Kahn","Shang Tsung","Baraka"]],[["Nightwolf","Sindel","Ermac"],["Shao Kahn"]],[["Rain"],["Kitana","Raiden"]]]},
{"w":["God of War","In the Public Domain","Company-Licensed"],"g":[["Kratos","Atreus","Mimir","Freya"],["Kratos","Deimos"],["Kratos","Calliope"]],"v":[[["Kratos"],["Zeus","Athena","Poseidon","Helios","Hermes","Hera","Hephaestus","Cronos","Thanatos","Hades","Perseus","Daedalus","Clotho","Atropos","Alecto","Tisiphone","Baldur"]],[["Deimos"],["Thanatos"]]]},
{"w":["The Witcher","CD Projekt Red","Dark Horse Comics"],"g":[["Geralt of Rivia","Yennefer","Ciri","Triss Merigold","Dandelion","Vesemir"]],"v":[]},
{"w":["The Last of Us","PlayStation Studios"],"g":[["Joel Miller","Ellie"]],"v":[]},
{"w":["Halo"],"g":[["Master Chief","Arbiter","Cortana"]],"v":[[["Master Chief"],["Grunt"]]]},
{"w":["Alien","20th Century Studios","Dark Horse Comics"],"g":[],"v":[[["Ellen Ripley"],["Xenomorph"]]]},
{"w":["Terminator","The Terminator","Dark Horse Comics"],"g":[],"v":[[["T-800","T-850","The Terminator"],["T-1000"]]]},
{"w":["Rocky"],"g":[],"v":[[["Rocky Balboa"],["Ivan Drago"]]]},
{"w":["Teenage Mutant Ninja Turtles","Company-Licensed"],"g":[["Splinter","Leonardo","Raphael","Donatello","Michelangelo","April O''Neil","Casey Jones"]],"v":[]},
{"w":["Neon Genesis Evangelion","Khara"],"g":[["Shinji Ikari","Asuka Langley Soryu","Rei Ayanami","Misato Katsuragi","Kaworu Nagisa"]],"v":[]},
{"w":["Attack on Titan","Kodansha"],"g":[["Eren Yeager","Mikasa Ackerman","Levi Ackerman"]],"v":[]},
{"w":["Jujutsu Kaisen","Shueisha"],"g":[["Yuji Itadori","Satoru Gojo"]],"v":[]},
{"w":["JoJo''s Bizarre Adventure","Shueisha"],"g":[],"v":[[["Jotaro Kujo"],["Dio Brando"]]]},
{"w":["Akira","Kodansha"],"g":[],"v":[[["Shotaro Kaneda"],["Tetsuo Shima"]]]},
{"w":["Ghost in the Shell","Kodansha"],"g":[["Motoko Kusanagi","Batou","Togusa"]],"v":[]},
{"w":["Hunter x Hunter","Shueisha"],"g":[["Gon Freecss","Killua Zoldyck"]],"v":[]},
{"w":["Star Trek","Company-Licensed"],"g":[["James T. Kirk","Spock","Leonard McCoy","Montgomery Scott","Nyota Uhura","Hikaru Sulu","Pavel Chekov"]],"v":[[["Jean-Luc Picard","Kathryn Janeway"],["Q"]]]},
{"w":["The Muppets","Disney"],"g":[["Kermit the Frog","Miss Piggy","Fozzie Bear","Gonzo","Rowlf","Scooter","Animal","Swedish Chef","Beaker","Dr. Bunsen Honeydew","Sam The Eagle","Rizzo","Lew Zealand","Sweetums"],["Dr. Teeth","Floyd","Janice","Zoot","Animal"],["Link Hogthrob","Dr. Strangepork","Miss Piggy"],["Statler","Waldorf"],["Kermit the Frog","Robin the Frog","Sweetums","Fozzie Bear"],["Gonzo","Camilla","Rizzo"],["Beauregard","Kermit the Frog","Scooter","Fozzie Bear"],["Pops","Kermit the Frog","Scooter"],["Wayne","Wanda"],["Wayne","Kermit the Frog","Sam The Eagle"],["Kermit the Frog","Dr. Teeth","Floyd","Janice","Zoot","Link Hogthrob"],["Bobby Benson","Kermit the Frog"],["Crazy Harry","Gonzo","Kermit the Frog"]],"v":[[["Statler","Waldorf"],["Fozzie Bear"]]]},
{"w":["Game of Thrones","A Song of Ice and Fire","House of the Dragon"],"g":[["Jon Snow","Samwell Tarly","Tormund Giantsbane"],["Jon Snow","Ghost"],["Jon Snow","Melisandre"],["Jon Snow","Ygritte"],["Jon Snow","Beric Dondarrion","Sandor Clegane","Tormund Giantsbane"],["Jon Snow","Daenerys Targaryen","Tyrion Lannister","Varys"],["Arya Stark","Jaqen H’ghar"],["Arya Stark","Sandor Clegane"],["Brienne of Tarth","Catelyn Stark","Sansa Stark","Arya Stark"],["Brienne of Tarth","Jaime Lannister"],["Sansa Stark","Theon Greyjoy"],["Robb Stark","Theon Greyjoy"],["Daenerys Targaryen","Drogon","Barristan Selmy","Khal Drogo"],["Daenerys Targaryen","Asha Greyjoy"],["Tyrion Lannister","Bronn","Varys","Jaime Lannister"],["Tyrion Lannister","Oberyn Martell"],["Bronn","Jaime Lannister"],["Cersei Lannister","Qyburn","Gregor Clegane"],["Cersei Lannister","Joffrey Baratheon","Tywin Lannister"],["Tywin Lannister","Gregor Clegane","Walder Frey","Roose Bolton"],["Eddard Stark","Robert Baratheon"],["Stannis Baratheon","Melisandre"],["Olenna Tyrell","Margaery Tyrell"],["Bran Stark","Hodor","Three-Eyed Raven"],["Ramsay Bolton","Roose Bolton","Walder Frey"],["Arthur Dayne","Rhaegar Targaryen"],["Rhaenyra Targaryen","Daemon Targaryen"],["Alicent Hightower","Aemond Targaryen"],["Petyr Baelish","Catelyn Stark"]],"v":[[["Jon Snow","Bran Stark","Arya Stark","Daenerys Targaryen","Three-Eyed Raven","Tormund Giantsbane","Beric Dondarrion","Melisandre"],["Night King"]],[["Jon Snow","Sansa Stark","Theon Greyjoy","Stannis Baratheon","Robb Stark"],["Ramsay Bolton"]],[["Arya Stark","Sansa Stark","Eddard Stark","Tyrion Lannister","Robb Stark","Catelyn Stark"],["Cersei Lannister","Joffrey Baratheon"]],[["Arya Stark"],["Walder Frey","Gregor Clegane"]],[["Robb Stark","Catelyn Stark"],["Walder Frey","Roose Bolton","Tywin Lannister","Jaime Lannister"]],[["Daenerys Targaryen"],["Cersei Lannister","Robert Baratheon"]],[["Tyrion Lannister"],["Tywin Lannister"]],[["Margaery Tyrell","Olenna Tyrell","Oberyn Martell"],["Cersei Lannister"]],[["Olenna Tyrell"],["Joffrey Baratheon","Jaime Lannister"]],[["Oberyn Martell","Sandor Clegane"],["Gregor Clegane"]],[["Oberyn Martell"],["Tywin Lannister"]],[["Eddard Stark","Sansa Stark","Arya Stark"],["Petyr Baelish"]],[["Eddard Stark","Robert Baratheon","Jaime Lannister"],["Aerys II Targaryen"]],[["Eddard Stark"],["Jaime Lannister","Arthur Dayne"]],[["Robert Baratheon"],["Rhaegar Targaryen"]],[["Stannis Baratheon"],["Joffrey Baratheon","Brienne of Tarth"]],[["Rhaenyra Targaryen","Daemon Targaryen"],["Alicent Hightower","Aemond Targaryen"]],[["Tormund Giantsbane"],["Ramsay Bolton"]]]},
{"w":["DC Comics"],"g":[["Robin","Batman","Nightwing","Alfred Pennyworth","Batgirl"],["Robin","Starfire","Beast Boy","Raven","Cyborg"],["Red Robin","Batman","Nightwing","Alfred Pennyworth","Batgirl"],["Red Robin","Superboy"],["Robin II","Batman","Alfred Pennyworth"],["Robin II","Starfire"],["Robin VI","Batman","Alfred Pennyworth"],["Question","Huntress","Batman","Green Arrow","Black Canary"]],"v":[[["Robin"],["Joker","Two-Face","Penguin","Riddler","Deathstroke","Mister Freeze"]],[["Red Robin"],["Ra''s Al Ghul","Joker","Captain Boomerang"]],[["Robin II"],["Joker","Two-Face"]],[["Killer Frost"],["Firestorm","Flash","Batman","Vixen"]]]},
{"w":["Marvel"],"g":[["Spider-Gwen","Spider-Man","Miles Morales"],["Scarlet Spider","Spider-Man"],["Psylocke","Wolverine","Storm","Rogue","Gambit","Colossus","Jubilee","Beast","Professor X"],["Marvel Girl","Cyclops","Beast","Iceman","Angel","Professor X"],["America Chavez","Doctor Strange","Wong"],["America Chavez","Kate Bishop","Wiccan","Hulkling"],["May Parker","Spider-Man","Mary Jane","Gwen Stacy"],["Red Hulk","Punisher","Elektra","Deadpool"]],"v":[[["Wolverine"],["Omega Red"]],[["Spider-Gwen"],["Kingpin","Vulture","Green Goblin","Lizard"]],[["Scarlet Spider"],["Kraven the Hunter","Green Goblin"]],[["Psylocke"],["Sabretooth","Apocalypse","Mister Sinister"]],[["Marvel Girl"],["Magneto","Mastermind"]],[["Black Panther"],["Killmonger"]],[["Killmonger"],["Shuri","Okoye"]],[["Green Goblin II"],["Spider-Man"]],[["Spider-Man"],["The Burglar"]],[["Hulk"],["Red Hulk"]],[["America Chavez"],["Scarlet Witch"]]]},
{"w":["Ben 10"],"g":[["Ben 10","Gwen Tennyson"],["Ben Tennyson","Gwen Tennyson"]],"v":[]},
{"w":["In the Public Domain"],"g":[["Icarus","Daedalus"]],"v":[]},
{"w":["Looney Tunes","DC Comics"],"g":[["Bugs Bunny","Daffy Duck","Porky Pig","Foghorn Leghorn","Speedy"],["Penelope Pussycat","Pepe Le Pew"],["Petunia Pig","Porky Pig"],["Hubie","Bertie"]],"v":[[["Bugs Bunny","Daffy Duck"],["Elmer Fudd","Yosemite Sam","Marvin the Martian"]],[["Bugs Bunny"],["Cecil Turtle","Tasmanian Devil"]],[["Foghorn Leghorn"],["Henery Hawk"]]]},
{"w":["Sesame Street"],"g":[["Elmo","Big Bird","Cookie Monster","Oscar the Grouch","Grover","The Count","Bert","Ernie","Telly Monster","Abby Cadabby","Rosita"]],"v":[]},
{"w":["Disney","Kingdom Hearts"],"g":[["Rafiki","Simba","Mufasa","Nala","Timon","Pumbaa","Zazu"],["Doc Hudson","Lightning McQueen","Tow Mater","Sally Carrera","Luigi","Guido","Lizzie","Ramone","Flo","Fillmore","Sarge"],["Pascal","Maximus","Flynn Rider"],["Meeko","Flit"],["Bobble","Clank","Clarion","Silvermist","Fawn","Iridessa","Rosetta"],["David Kawena","Cobra Bubbles","Lilo","Stitch","Nani","Jumba","Pleakley"],["King Hubert","King Stefan","Prince Phillip","Aurora","Queen Leah"],["Fa Zhou","Cri-Kee","Mushu","Li Shang","Khan"],["Queen Iduna","Elsa","Anna"],["Marshmallow","Elsa","Olaf"],["George Darling","Mary Darling","Wendy Darling"],["Riley Andersen","Joy","Sadness","Anger","Fear","Disgust"],["Pintel","Ragetti","Captain Barbossa"],["Molly Davis","Andy Davis","Sheriff Woody","Buzz Lightyear"],["Mary Poppins","Bert"],["Mickey Mouse","Minnie Mouse","Donald Duck","Daisy Duck","Goofy","Pluto"],["Miss Quackfaster","Donald Duck"]],"v":[[["Rafiki","Simba","Mufasa","Nala"],["Scar"]],[["Pintel"],["Captain Jack Sparrow","Will Turner","Elizabeth Swann"]],[["Bonnie Rockwaller"],["Kim Possible"]],[["King Stefan","King Hubert","Queen Leah"],["Maleficent"]],[["Fa Zhou"],["Shan Yu"]],[["Mickey Mouse","Donald Duck"],["Pete"]],[["Lightning McQueen"],["Chick Hicks"]]]},
{"w":["Dupuis"],"g":[["Papa Smurf","Smurfette","Brainy Smurf","Hefty Smurf","Clumsy Smurf","Jokey Smurf"]],"v":[[["Papa Smurf","Smurfette","Brainy Smurf"],["Gargamel","Azrael"]]]},
{"w":["Konami","Metal Gear"],"g":[["Solid Snake","Otacon","Meryl Silverburgh","Roy Campbell","Gray Fox","Naomi Hunter"],["Solid Snake","Chico"]],"v":[[["Solid Snake"],["Liquid Snake","Revolver Ocelot","Psycho Mantis","Vulcan Raven","Sniper Wolf","Solidus","Big Boss"]]]},
{"w":["The Lord of the Rings","Company-Licensed"],"g":[["Gandalf","Aragorn","Frodo Baggins","Samwise Gamgee","Bilbo Baggins","Legolas","Gimli","Boromir"]],"v":[[["Gandalf","Aragorn","Frodo Baggins"],["Saruman"]],[["Frodo Baggins","Samwise Gamgee","Bilbo Baggins"],["Gollum"]]]},
{"w":["Disney"],"g":[["Captain Jack Sparrow","Will Turner","Elizabeth Swann"],["Sheriff Woody","Buzz Lightyear","Jessie","Rex","Hamm","Slinky Dog","Bullseye"],["Tow Mater","Lightning McQueen","Sally Carrera","Doc Hudson","Finn McMissile"]],"v":[[["Captain Jack Sparrow","Will Turner","Elizabeth Swann"],["Captain Barbossa"]],[["Sheriff Woody","Buzz Lightyear"],["Stinky Pete","Sid Phillips"]]]},
{"w":["Creator-Owned"],"g":[["Mike Hammer","Velda"]],"v":[]}
]';
begin
  with c as (select ord, v from jsonb_array_elements(casts) with ordinality as t(v, ord)),
  one_way as (
    select c.ord, a, b, false as foe from c cross join lateral jsonb_array_elements(v->'g') as g
    cross join lateral jsonb_array_elements_text(g) as a cross join lateral jsonb_array_elements_text(g) as b
    union
    select c.ord, a, b, true from c cross join lateral jsonb_array_elements(v->'v') as g
    cross join lateral jsonb_array_elements_text(g->0) as a cross join lateral jsonb_array_elements_text(g->1) as b
  ),
  pairs as (select ord, a, b, foe from one_way where a <> b union select ord, b, a, foe from one_way where a <> b),
  -- Of everybody with that name, the best known one from that world.
  who as (
    select distinct on (n.ord, n.a) n.ord, n.a as name, h.id
    from (select distinct ord, a from pairs) n join c on c.ord = n.ord
    join public.heroes h on h.name = n.a and (c.v->'w' ? h.publisher or c.v->'w' ? h.franchise)
    order by n.ord, n.a, h.fame_score desc nulls last, h.issue_count desc nulls last, h.id
  ),
  more as (
    select x.id, coalesce(array_agg(distinct p.b) filter (where not p.foe), '{}') as f,
           coalesce(array_agg(distinct p.b) filter (where p.foe), '{}') as e
    from pairs p join who x on x.ord = p.ord and x.name = p.a join who y on y.ord = p.ord and y.name = p.b
    where x.id <> y.id group by x.id
  )
  update public.heroes h
  set friends = coalesce(h.friends, '{}') || array(select unnest(m.f) except select unnest(h.friends)),
      enemies = coalesce(h.enemies, '{}') || array(select unnest(m.e) except select unnest(h.enemies))
  from more m where h.id = m.id
    and not (m.f <@ coalesce(h.friends, '{}') and m.e <@ coalesce(h.enemies, '{}'));
end $hand$;

do $rules$
declare
  def text;
  fn regprocedure;
  swap text[];
begin
  -- How big a team is, and a name that belongs to the same story before the same company.
  foreach swap slice 1 in array array[
    ['relating.set_out()',
     'row_number() over (partition by team order by n) as rn from relating.member',
     'row_number() over (partition by team order by n) as rn, count(*) over (partition by team)::integer as size from relating.member'],
    ['relating.set_out()', '  select team, n from (', '  select team, n, size from ('],
    ['relating.name_names()',
     'order by x.n, k.foe, said, (y.publisher is not distinct from x.publisher) desc,',
     'order by x.n, k.foe, said, (y.publisher is not distinct from x.publisher or coalesce(y.franchise = x.franchise, false)) desc,'],
    ['relating.relate(integer,integer)', '0::real as share, 0 as seen
', '0::real as share, 0 as seen, null::integer as size
'],
    ['relating.relate(integer,integer)', '0, 1, 0, 0, 0, 0, 0
', '0, 1, 0, 0, 0, 0, 0, null
'],
    ['relating.relate(integer,integer)', '0, 0, 0, 0, 0, times, 0, 0, 0 from', '0, 0, 0, 0, 0, times, 0, 0, 0, null from'],
    ['relating.relate(integer,integer)', '0, 0, 0, 0, 0, 0, times, share, 0 from', '0, 0, 0, 0, 0, 0, times, share, 0, null from'],
    ['relating.relate(integer,integer)', 'count(*)::integer, 0, 0, 0, 0
', 'count(*)::integer, 0, 0, 0, 0, min(o.size)
'],
    ['relating.relate(integer,integer)', '0, 0, 0, 0, 0, 0, 0, 0, count(*)::integer
', '0, 0, 0, 0, 0, 0, 0, 0, count(*)::integer, null
'],
    ['relating.relate(integer,integer)', 'max(seen) as seen
', 'max(seen) as seen, min(size) as size
'],
    -- Batman was in the Green Lantern Corps for a day, and never met most of it. Out of a big team
    -- it is the ones in his story, or out of more than one team with him.
    ['relating.relate(integer,integer)',
     'and (fame < 5 or theirs >= 12 or shared > 1)',
     'and (fame < 5 or mo + mi > 0 or (theirs >= 12 and (size <= 60 or shared > 2)))'],
    ['relating.relate(integer,integer)',
     'or (mi > 0 and share >= 0.2))',
     'or (mi > 0 and share >= 0.2 and (fame < 5 or theirs >= 4)))'],
    -- Whoever is written about with them before whoever was only in the same film.
    ['relating.relate(integer,integer)', 'fame, score, ''story'' from', 'fame, score + case when mo + mi > 0 then 3 else 0 end, ''story'' from'],
    -- The first two steps read everybody there is, and that is half a minute on a busy day.
    ['public.rebuild_hero_relationships()', '''45s''', '''100s''']
  ] loop
    fn := swap[1]::regprocedure;
    def := pg_get_functiondef(fn);
    if position(swap[3] in def) = 0 then
      if position(swap[2] in def) = 0 then raise exception '% is some other way now: %', swap[1], swap[2]; end if;
      execute replace(def, swap[2], swap[3]);
    end if;
  end loop;

  -- The web left out everybody in the list of famous fights, because Batman against Superman is in
  -- it, and that took the Joker with it. Two of them on opposite sides are enemies.
  def := pg_get_functiondef('public.get_hero_neighborhood'::regproc);
  if position('kind_ord = 3' in def) = 0 then
    foreach swap slice 1 in array array[
      ['r.source is distinct from ''curated''', '(r.source is distinct from ''curated'' or exists (
          select 1 from public.heroes x, public.heroes y where x.id = r.hero_id and y.id = r.related_id
            and (x.alignment, y.alignment) in ((''good'', ''bad''), (''bad'', ''good''))))'],
      -- Half as many of a team as of friends, and nobody else off it while there is a friend left.
      ['(k_rn > greatest(3, p_limit / 3)),
             same_universe desc,', '(k_rn > greatest(3, p_limit / case when kind_ord = 3 then 6 else 3 end)),
             same_universe desc,
             (kind_ord = 3 and k_rn > greatest(3, p_limit / 6)),']
    ] loop
      if position(swap[1] in def) = 0 then raise exception 'the web is some other way now: %', swap[1]; end if;
      def := replace(def, swap[1], swap[2]);
    end loop;
    execute def;
  end if;
end $rules$;
