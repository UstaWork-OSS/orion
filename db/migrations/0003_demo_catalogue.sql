-- The labelled sample catalogue every new shop opens with, on the live site
-- too. settings.is_demo marks it as such; everything here can be edited or
-- replaced later. Contact and bank details are examples and reach nobody.
SET LOCAL lock_timeout = '5s';

INSERT INTO settings (
  store_name, tagline_en, tagline_tr, is_demo, phone, email, address,
  shipping_kurus, free_shipping_from_kurus, vat_percent, low_stock_threshold,
  delivery_terms_en, delivery_terms_tr, return_terms_en, return_terms_tr,
  bank_name, bank_account_holder, bank_iban, bank_is_example
) VALUES (
  'UstaWork Orion',
  'Design and home goods, made to be used every day',
  'Her gün kullanılmak için yapılmış tasarım ve ev ürünleri',
  true,
  '+90 212 000 00 00',
  'hello@example.com',
  'Örnek Mah. Örnek Sok. No: 1, Beyoğlu / İstanbul (örnek adres)',
  8990, 150000, 20, 5,
  'Sample terms: orders are handed to the carrier within 1-3 working days and usually arrive 1-3 working days later, anywhere in Türkiye. Delivery is ₺89.90, and free from ₺1,500.',
  'Örnek koşullar: Siparişler 1-3 iş günü içinde kargoya verilir ve Türkiye''nin her yerine genellikle 1-3 iş gününde ulaşır. Kargo ücreti ₺89,90, ₺1.500 ve üzeri ücretsizdir.',
  'Sample terms: unused goods can be returned within 14 days of delivery in their original packaging. Contact us first with your order code.',
  'Örnek koşullar: Kullanılmamış ürünler, teslimattan itibaren 14 gün içinde orijinal ambalajıyla iade edilebilir. Önce sipariş kodunuzla bize ulaşın.',
  'Örnek Bank (example)',
  'UstaWork Orion (örnek hesap / example account)',
  'TR00 0000 0000 0000 0000 0000 00',
  true
);

INSERT INTO categories (slug, title_en, title_tr, position) VALUES
  ('kitchen', 'Kitchen & table', 'Mutfak ve sofra', 1),
  ('textiles', 'Textiles', 'Tekstil', 2),
  ('lighting', 'Lighting', 'Aydınlatma', 3),
  ('decor', 'Decor', 'Dekorasyon', 4);

-- position is the featured order; days_ago spreads the newest-first order.
INSERT INTO products (
  slug, category_id, status, is_featured, is_new, position, created_at,
  title_en, title_tr, description_en, description_tr,
  materials_en, materials_tr, care_en, care_tr, dimensions_en, dimensions_tr)
SELECT p.slug, c.id, 'active', p.is_featured, p.is_new, p.position, now() - make_interval(days => p.days_ago),
  p.title_en, p.title_tr, p.description_en, p.description_tr,
  p.materials_en, p.materials_tr, p.care_en, p.care_tr, p.dimensions_en, p.dimensions_tr
FROM (VALUES
  ('speckled-mug', 'kitchen', true, false, 1, 60,
   'Speckled stoneware mug', 'Benekli stoneware kupa',
   'A rounded mug with a generous handle and a glaze that freckles differently on every piece.',
   'Rahat kulplu, yuvarlak hatlı bir kupa. Sırındaki benekler her parçada farklıdır.',
   'Glazed stoneware', 'Sırlı stoneware seramik',
   'Dishwasher and microwave safe.', 'Bulaşık makinesi ve mikrodalgaya uygundur.',
   '9 cm tall, 8.5 cm across, 320 ml', 'Yükseklik 9 cm, çap 8,5 cm, 320 ml'),
  ('stoneware-dinner-plate', 'kitchen', false, false, 9, 75,
   'Stoneware dinner plate', 'Stoneware servis tabağı',
   'A flat, wide plate with a softly raised rim. It stacks neatly and suits everyday meals.',
   'Kenarı hafif yükselen, geniş ve düz bir tabak. Üst üste düzgün durur, her günkü sofraya uyar.',
   'Glazed stoneware', 'Sırlı stoneware seramik',
   'Dishwasher and microwave safe.', 'Bulaşık makinesi ve mikrodalgaya uygundur.',
   '27 cm across, 2.5 cm tall', 'Çap 27 cm, yükseklik 2,5 cm'),
  ('serving-bowl', 'kitchen', true, true, 5, 6,
   'Wide serving bowl', 'Geniş servis kasesi',
   'A low, open bowl for salads, pasta or fruit in the middle of the table.',
   'Salata, makarna ya da meyve için sofranın ortasına yakışan alçak ve geniş bir kase.',
   'Glazed stoneware', 'Sırlı stoneware seramik',
   'Dishwasher safe. Avoid sudden changes of temperature.', 'Bulaşık makinesine uygundur. Ani sıcaklık değişiminden kaçının.',
   '30 cm across, 8 cm tall, 2.4 l', 'Çap 30 cm, yükseklik 8 cm, 2,4 l'),
  ('olive-wood-board', 'kitchen', true, false, 6, 48,
   'Olive wood board', 'Zeytin ağacı kesme tahtası',
   'A solid board for cutting and serving. The grain is different on every piece.',
   'Kesmek ve servis yapmak için masif bir tahta. Damarları her parçada farklıdır.',
   'Solid olive wood, food-safe oil', 'Masif zeytin ağacı, gıdaya uygun yağ',
   'Wash by hand, dry upright and oil from time to time.', 'Elde yıkayın, dik kurutun ve ara sıra yağlayın.',
   'Medium 35 x 18 cm, large 45 x 22 cm, 2 cm thick', 'Orta 35 x 18 cm, büyük 45 x 22 cm, kalınlık 2 cm'),
  ('glass-carafe', 'kitchen', false, false, 10, 90,
   'Glass carafe', 'Cam sürahi',
   'A slim-necked carafe for water, juice or wine that fits a fridge door.',
   'Su, meyve suyu ya da şarap için ince boyunlu, buzdolabı kapağına sığan bir sürahi.',
   'Borosilicate glass', 'Borosilikat cam',
   'Dishwasher safe on the upper rack.', 'Bulaşık makinesinin üst rafında yıkanabilir.',
   '26 cm tall, 9.5 cm across, 1 l', 'Yükseklik 26 cm, çap 9,5 cm, 1 l'),
  ('linen-tablecloth', 'textiles', true, false, 7, 40,
   'Washed linen tablecloth', 'Yıkanmış keten masa örtüsü',
   'Heavy linen, washed for a relaxed fall that needs no ironing.',
   'Yıkanarak yumuşatılmış, ütü istemeden dökümlü duran ağır keten.',
   '100% linen, 200 g/m²', '%100 keten, 200 g/m²',
   'Machine wash at 40 °C. Dry on the line.', '40 °C''de makinede yıkayın. Asarak kurutun.',
   '140 x 220 cm or 150 x 300 cm', '140 x 220 cm veya 150 x 300 cm'),
  ('linen-napkin-set', 'textiles', false, false, 11, 41,
   'Linen napkins, set of four', 'Dörtlü keten peçete seti',
   'Four napkins with mitred corners, cut from the same linen as our tablecloth.',
   'Masa örtümüzle aynı ketenden, köşeleri gönye dikişli dört peçete.',
   '100% linen, 200 g/m²', '%100 keten, 200 g/m²',
   'Machine wash at 40 °C.', '40 °C''de makinede yıkayın.',
   '45 x 45 cm each', 'Her biri 45 x 45 cm'),
  ('wool-throw', 'textiles', true, false, 3, 30,
   'Wool throw', 'Yün battaniye',
   'A warm, medium-weight throw with a short fringe for the sofa or the foot of the bed.',
   'Koltuk ya da yatak ucu için kısa püsküllü, sıcak ve orta ağırlıkta bir battaniye.',
   '100% wool', '%100 yün',
   'Air often. Dry clean or wash by hand in cold water.', 'Sık sık havalandırın. Kuru temizleme ya da soğuk suda elde yıkama.',
   '130 x 180 cm', '130 x 180 cm'),
  ('linen-cushion-cover', 'textiles', false, true, 12, 10,
   'Linen cushion cover', 'Keten kırlent kılıfı',
   'A plain cover with a hidden zip. The inner cushion is not included.',
   'Gizli fermuarlı, sade bir kılıf. İç yastık dahil değildir.',
   '100% linen', '%100 keten',
   'Machine wash at 30 °C with the zip closed.', 'Fermuarı kapalı olarak 30 °C''de makinede yıkayın.',
   '45 x 45 cm or 50 x 70 cm', '45 x 45 cm veya 50 x 70 cm'),
  ('waffle-towel', 'textiles', false, false, 13, 55,
   'Waffle towel', 'Waffle dokuma havlu',
   'A light, absorbent towel that dries quickly and takes little space.',
   'Hafif, emici, çabuk kuruyan ve az yer kaplayan bir havlu.',
   '100% cotton', '%100 pamuk',
   'Machine wash at 60 °C. Do not use softener.', '60 °C''de makinede yıkayın. Yumuşatıcı kullanmayın.',
   'Hand 50 x 90 cm, bath 80 x 150 cm', 'El havlusu 50 x 90 cm, banyo havlusu 80 x 150 cm'),
  ('brass-table-lamp', 'lighting', true, true, 2, 3,
   'Brass table lamp', 'Pirinç masa lambası',
   'A small lamp with a domed shade that throws a warm pool of light downwards.',
   'Kubbe başlığıyla ışığı aşağıya, sıcak bir halka gibi veren küçük bir lamba.',
   'Brushed brass, fabric-covered cable', 'Fırçalanmış pirinç, kumaş kaplı kablo',
   'Wipe with a dry cloth. E14 bulb, 25 W at most, not included.', 'Kuru bezle silin. E14 ampul, en çok 25 W, dahil değildir.',
   '38 cm tall, shade 24 cm across', 'Yükseklik 38 cm, başlık çapı 24 cm'),
  ('glass-pendant-light', 'lighting', false, false, 14, 65,
   'Glass pendant light', 'Cam sarkıt lamba',
   'A mouth-blown shade for over a table or a kitchen counter.',
   'Masa ya da mutfak tezgâhı üstü için üfleme cam bir sarkıt.',
   'Mouth-blown glass, brass fitting', 'Üfleme cam, pirinç duy',
   'Switch off and let it cool before wiping. E27 bulb, 40 W at most, not included.', 'Silmeden önce kapatıp soğumasını bekleyin. E27 ampul, en çok 40 W, dahil değildir.',
   'Small 20 cm, large 30 cm across; 150 cm cable', 'Küçük 20 cm, büyük 30 cm çap; 150 cm kablo'),
  ('brass-candle-holder', 'decor', false, false, 15, 80,
   'Brass candle holder', 'Pirinç şamdan',
   'A weighted holder for one taper candle. Lovely alone, better in uneven numbers.',
   'Tek bir çubuk mum için ağır tabanlı şamdan. Tek başına güzel, birkaçı bir arada daha da güzel.',
   'Solid brass', 'Masif pirinç',
   'Polish with a soft cloth, or let it darken.', 'Yumuşak bezle parlatın ya da doğal haliyle kararmaya bırakın.',
   'Low 8 cm, tall 16 cm; for 2.2 cm candles', 'Alçak 8 cm, yüksek 16 cm; 2,2 cm mumlar için'),
  ('ceramic-vase', 'decor', true, true, 4, 2,
   'Ceramic vase', 'Seramik vazo',
   'A matt vase with a narrow neck that holds a few stems without fuss.',
   'Birkaç dalı zahmetsizce tutan, dar boyunlu mat bir vazo.',
   'Unglazed outside, glazed inside', 'Dışı sırsız, içi sırlı seramik',
   'Rinse by hand. Use a coaster on delicate surfaces.', 'Elde durulayın. Hassas yüzeylerde altlık kullanın.',
   'Small 18 cm, large 28 cm tall', 'Küçük 18 cm, büyük 28 cm yükseklik'),
  ('round-wall-mirror', 'decor', true, false, 8, 25,
   'Round wall mirror', 'Yuvarlak duvar aynası',
   'A round mirror in a slim frame, with the wall fixing already on the back.',
   'İnce çerçeveli yuvarlak ayna. Duvar askısı arkasında takılı gelir.',
   'Mirror glass, metal frame', 'Ayna cam, metal çerçeve',
   'Clean with a damp cloth, not with spray on the frame.', 'Nemli bezle silin, çerçeveye sprey sıkmayın.',
   '60 cm or 80 cm across, 2.5 cm deep', '60 cm veya 80 cm çap, 2,5 cm derinlik'),
  ('scented-candle', 'decor', false, true, 16, 8,
   'Scented candle', 'Kokulu mum',
   'A calm scent of fig leaf and cedar in a glass you can use again.',
   'Yeniden kullanabileceğiniz bir bardakta, incir yaprağı ve sedirin sakin kokusu.',
   'Soy wax, cotton wick, glass', 'Soya mumu, pamuk fitil, cam',
   'Trim the wick to 5 mm. Never leave it burning unattended.', 'Fitili 5 mm''ye kısaltın. Yanarken başından ayrılmayın.',
   '180 g, about 35 hours, or 400 g, about 70 hours', '180 g, yaklaşık 35 saat veya 400 g, yaklaşık 70 saat')
) AS p (slug, category, is_featured, is_new, position, days_ago,
  title_en, title_tr, description_en, description_tr,
  materials_en, materials_tr, care_en, care_tr, dimensions_en, dimensions_tr)
JOIN categories c ON c.slug = p.category;

INSERT INTO product_images (product_id, view, alt_en, alt_tr, position)
SELECT p.id, v.view, p.title_en || v.suffix_en, p.title_tr || v.suffix_tr, v.position
FROM products p
CROSS JOIN (VALUES
  ('main', '', '', 1),
  ('detail', ', seen close up', ', yakından görünüm', 2),
  ('room', ', shown in a home', ', ev ortamında', 3)
) AS v (view, suffix_en, suffix_tr, position);

INSERT INTO product_colors (product_id, key, label_en, label_tr, hex, position)
SELECT p.id, c.key, c.label_en, c.label_tr, c.hex, k.position
FROM (VALUES
  ('speckled-mug', ARRAY['sand', 'sage', 'charcoal']),
  ('stoneware-dinner-plate', ARRAY['sand', 'charcoal']),
  ('serving-bowl', ARRAY['sand', 'sage']),
  ('linen-tablecloth', ARRAY['natural', 'olive']),
  ('linen-napkin-set', ARRAY['natural', 'olive', 'terracotta']),
  ('wool-throw', ARRAY['natural', 'terracotta', 'charcoal']),
  ('linen-cushion-cover', ARRAY['natural', 'terracotta']),
  ('waffle-towel', ARRAY['white', 'sage']),
  ('glass-pendant-light', ARRAY['clear', 'amber']),
  ('ceramic-vase', ARRAY['white', 'terracotta']),
  ('round-wall-mirror', ARRAY['brass', 'black'])
) AS x (slug, keys)
JOIN products p ON p.slug = x.slug
CROSS JOIN LATERAL unnest(x.keys) WITH ORDINALITY AS k (key, position)
JOIN (VALUES
  ('sand', 'Sand', 'Kum', '#d9c7a8'),
  ('sage', 'Sage', 'Adaçayı', '#9caf94'),
  ('charcoal', 'Charcoal', 'Antrasit', '#3b3d40'),
  ('natural', 'Natural', 'Doğal', '#e6dcc8'),
  ('olive', 'Olive', 'Zeytin yeşili', '#6f7349'),
  ('terracotta', 'Terracotta', 'Kiremit', '#b9603f'),
  ('white', 'White', 'Beyaz', '#f7f5f0'),
  ('clear', 'Clear', 'Şeffaf', '#dfe9ea'),
  ('amber', 'Amber', 'Amber', '#c98a3a'),
  ('brass', 'Brass', 'Pirinç', '#b8934a'),
  ('black', 'Black', 'Siyah', '#1f1f1f')
) AS c (key, label_en, label_tr, hex) ON c.key = k.key;

INSERT INTO product_sizes (product_id, key, label_en, label_tr, position)
SELECT p.id, s.key, s.label_en, s.label_tr, s.position
FROM (VALUES
  ('olive-wood-board', 'm', 'Medium, 35 cm', 'Orta, 35 cm', 1),
  ('olive-wood-board', 'l', 'Large, 45 cm', 'Büyük, 45 cm', 2),
  ('linen-tablecloth', '140x220', '140 x 220 cm', '140 x 220 cm', 1),
  ('linen-tablecloth', '150x300', '150 x 300 cm', '150 x 300 cm', 2),
  ('linen-cushion-cover', '45x45', '45 x 45 cm', '45 x 45 cm', 1),
  ('linen-cushion-cover', '50x70', '50 x 70 cm', '50 x 70 cm', 2),
  ('waffle-towel', 'hand', 'Hand towel', 'El havlusu', 1),
  ('waffle-towel', 'bath', 'Bath towel', 'Banyo havlusu', 2),
  ('glass-pendant-light', 's', 'Small, 20 cm', 'Küçük, 20 cm', 1),
  ('glass-pendant-light', 'l', 'Large, 30 cm', 'Büyük, 30 cm', 2),
  ('brass-candle-holder', 'low', 'Low, 8 cm', 'Alçak, 8 cm', 1),
  ('brass-candle-holder', 'tall', 'Tall, 16 cm', 'Yüksek, 16 cm', 2),
  ('ceramic-vase', 's', 'Small, 18 cm', 'Küçük, 18 cm', 1),
  ('ceramic-vase', 'l', 'Large, 28 cm', 'Büyük, 28 cm', 2),
  ('round-wall-mirror', '60', '60 cm', '60 cm', 1),
  ('round-wall-mirror', '80', '80 cm', '80 cm', 2),
  ('scented-candle', '180g', '180 g', '180 g', 1),
  ('scented-candle', '400g', '400 g', '400 g', 2)
) AS s (slug, key, label_en, label_tr, position)
JOIN products p ON p.slug = s.slug;

INSERT INTO product_variants (product_id, sku, color_key, size_key, price_kurus, compare_at_kurus, stock, position)
SELECT p.id, v.sku, v.color_key, v.size_key, v.price_kurus, v.compare_at_kurus, v.stock,
  row_number() OVER (PARTITION BY p.id ORDER BY v.sku)
FROM (VALUES
  ('speckled-mug', 'MUG-1-SAND', 'sand', NULL, 42000, NULL::integer, 48),
  ('speckled-mug', 'MUG-2-SAGE', 'sage', NULL, 42000, NULL, 31),
  ('speckled-mug', 'MUG-3-CHARCOAL', 'charcoal', NULL, 42000, NULL, 4),
  ('stoneware-dinner-plate', 'PLATE-1-SAND', 'sand', NULL, 59000, NULL, 40),
  ('stoneware-dinner-plate', 'PLATE-2-CHARCOAL', 'charcoal', NULL, 59000, NULL, 22),
  ('serving-bowl', 'BOWL-1-SAND', 'sand', NULL, 129000, NULL, 14),
  ('serving-bowl', 'BOWL-2-SAGE', 'sage', NULL, 129000, NULL, 0),
  ('olive-wood-board', 'BOARD-1-M', NULL, 'm', 98000, NULL, 18),
  ('olive-wood-board', 'BOARD-2-L', NULL, 'l', 139000, NULL, 9),
  ('glass-carafe', 'CARAFE-1', NULL, NULL, 64000, 76000, 26),
  ('linen-tablecloth', 'CLOTH-1-NATURAL-220', 'natural', '140x220', 245000, NULL, 12),
  ('linen-tablecloth', 'CLOTH-2-NATURAL-300', 'natural', '150x300', 325000, NULL, 7),
  ('linen-tablecloth', 'CLOTH-3-OLIVE-220', 'olive', '140x220', 245000, NULL, 8),
  ('linen-tablecloth', 'CLOTH-4-OLIVE-300', 'olive', '150x300', 325000, NULL, 0),
  ('linen-napkin-set', 'NAPKIN-1-NATURAL', 'natural', NULL, 89000, NULL, 30),
  ('linen-napkin-set', 'NAPKIN-2-OLIVE', 'olive', NULL, 89000, NULL, 16),
  ('linen-napkin-set', 'NAPKIN-3-TERRACOTTA', 'terracotta', NULL, 89000, NULL, 11),
  ('wool-throw', 'THROW-1-NATURAL', 'natural', NULL, 289000, 349000, 10),
  ('wool-throw', 'THROW-2-TERRACOTTA', 'terracotta', NULL, 289000, 349000, 3),
  ('wool-throw', 'THROW-3-CHARCOAL', 'charcoal', NULL, 289000, 349000, 8),
  ('linen-cushion-cover', 'CUSHION-1-NATURAL-45', 'natural', '45x45', 69000, NULL, 25),
  ('linen-cushion-cover', 'CUSHION-2-NATURAL-70', 'natural', '50x70', 84000, NULL, 13),
  ('linen-cushion-cover', 'CUSHION-3-TERRACOTTA-45', 'terracotta', '45x45', 69000, NULL, 19),
  ('linen-cushion-cover', 'CUSHION-4-TERRACOTTA-70', 'terracotta', '50x70', 84000, NULL, 2),
  ('waffle-towel', 'TOWEL-1-WHITE-HAND', 'white', 'hand', 34000, NULL, 44),
  ('waffle-towel', 'TOWEL-2-WHITE-BATH', 'white', 'bath', 69000, NULL, 28),
  ('waffle-towel', 'TOWEL-3-SAGE-HAND', 'sage', 'hand', 34000, NULL, 36),
  ('waffle-towel', 'TOWEL-4-SAGE-BATH', 'sage', 'bath', 69000, NULL, 15),
  ('brass-table-lamp', 'LAMP-1', NULL, NULL, 495000, NULL, 4),
  ('glass-pendant-light', 'PENDANT-1-CLEAR-S', 'clear', 's', 385000, NULL, 0),
  ('glass-pendant-light', 'PENDANT-2-CLEAR-L', 'clear', 'l', 540000, NULL, 0),
  ('glass-pendant-light', 'PENDANT-3-AMBER-S', 'amber', 's', 385000, NULL, 0),
  ('glass-pendant-light', 'PENDANT-4-AMBER-L', 'amber', 'l', 540000, NULL, 0),
  ('brass-candle-holder', 'HOLDER-1-LOW', NULL, 'low', 64000, NULL, 20),
  ('brass-candle-holder', 'HOLDER-2-TALL', NULL, 'tall', 98000, NULL, 12),
  ('ceramic-vase', 'VASE-1-WHITE-S', 'white', 's', 95000, NULL, 17),
  ('ceramic-vase', 'VASE-2-WHITE-L', 'white', 'l', 165000, NULL, 6),
  ('ceramic-vase', 'VASE-3-TERRACOTTA-S', 'terracotta', 's', 95000, NULL, 9),
  ('ceramic-vase', 'VASE-4-TERRACOTTA-L', 'terracotta', 'l', 165000, NULL, 0),
  ('round-wall-mirror', 'MIRROR-1-BRASS-60', 'brass', '60', 320000, NULL, 7),
  ('round-wall-mirror', 'MIRROR-2-BRASS-80', 'brass', '80', 460000, NULL, 3),
  ('round-wall-mirror', 'MIRROR-3-BLACK-60', 'black', '60', 320000, NULL, 9),
  ('round-wall-mirror', 'MIRROR-4-BLACK-80', 'black', '80', 460000, NULL, 6),
  ('scented-candle', 'CANDLE-1-180', NULL, '180g', 52000, NULL, 33),
  ('scented-candle', 'CANDLE-2-400', NULL, '400g', 86000, NULL, 14)
) AS v (slug, sku, color_key, size_key, price_kurus, compare_at_kurus, stock)
JOIN products p ON p.slug = v.slug;

INSERT INTO collections (slug, title_en, title_tr, description_en, description_tr, image_product_id, position)
SELECT c.slug, c.title_en, c.title_tr, c.description_en, c.description_tr, p.id, c.position
FROM (VALUES
  ('the-long-table', 'The long table', 'Uzun sofra',
   'Stoneware, linen and wood for meals that take their time.', 'Acelesiz sofralar için seramik, keten ve ahşap.',
   'linen-tablecloth', 1),
  ('warm-light', 'Warm light', 'Sıcak ışık',
   'Lamps, brass and candles for the end of the day.', 'Günün sonu için lambalar, pirinç ve mumlar.',
   'brass-table-lamp', 2),
  ('soft-layers', 'Soft layers', 'Yumuşak dokular',
   'Wool, linen and cotton for rooms you want to stay in.', 'İçinde kalmak isteyeceğiniz odalar için yün, keten ve pamuk.',
   'wool-throw', 3),
  ('small-gifts', 'Small gifts', 'Küçük hediyeler',
   'Good things that are easy to give.', 'Vermesi kolay, güzel şeyler.',
   'scented-candle', 4)
) AS c (slug, title_en, title_tr, description_en, description_tr, image_slug, position)
JOIN products p ON p.slug = c.image_slug;

INSERT INTO collection_products (collection_id, product_id, position)
SELECT c.id, p.id, k.position
FROM (VALUES
  ('the-long-table', ARRAY['linen-tablecloth', 'stoneware-dinner-plate', 'serving-bowl', 'linen-napkin-set', 'olive-wood-board', 'glass-carafe']),
  ('warm-light', ARRAY['brass-table-lamp', 'glass-pendant-light', 'brass-candle-holder', 'scented-candle']),
  ('soft-layers', ARRAY['wool-throw', 'linen-cushion-cover', 'waffle-towel', 'linen-tablecloth']),
  ('small-gifts', ARRAY['scented-candle', 'speckled-mug', 'brass-candle-holder', 'linen-napkin-set', 'ceramic-vase'])
) AS x (slug, products)
JOIN collections c ON c.slug = x.slug
CROSS JOIN LATERAL unnest(x.products) WITH ORDINALITY AS k (slug, position)
JOIN products p ON p.slug = k.slug;

-- SPRING25 has expired and FIRSTLIGHT works for one order only, so every
-- answer a code can get may be tried.
INSERT INTO discounts (code, kind, percent, amount_kurus, min_subtotal_kurus, expires_at, usage_limit) VALUES
  ('WELCOME10', 'percent', 10, NULL, 0, NULL, NULL),
  ('ORION150', 'fixed', NULL, 15000, 150000, NULL, NULL),
  ('SPRING25', 'percent', 25, NULL, 0, '2025-06-01 00:00:00+03', NULL),
  ('FIRSTLIGHT', 'fixed', NULL, 20000, 0, NULL, 1);
