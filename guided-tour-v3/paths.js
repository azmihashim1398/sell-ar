window.TOUR_PATHS = [
  {
    "visitor": {
      "title": [
        "Meet our energy-wise building",
        "Kenali bangunan cekap tenaga"
      ],
      "lead": [
        "This building is designed to use less electricity and make its own solar power. Look for three ideas: save energy, cool efficiently and generate electricity.",
        "Bangunan ini direka untuk menggunakan kurang elektrik dan menjana kuasa suria sendiri. Cari tiga idea: jimat tenaga, sejukkan dengan cekap dan jana elektrik."
      ],
      "prompt": [
        "What should we do first?",
        "Apakah yang perlu dilakukan dahulu?"
      ],
      "options": [
        [
          "Save energy",
          "Jimat tenaga"
        ],
        [
          "Add more equipment",
          "Tambah peralatan"
        ]
      ],
      "responses": [
        [
          "Exactly! Lower demand means less energy has to be supplied.",
          "Betul! Permintaan yang lebih rendah mengurangkan tenaga yang perlu dibekalkan."
        ],
        [
          "Try reducing energy demand before adding supply.",
          "Cuba kurangkan permintaan tenaga sebelum menambah bekalan."
        ]
      ],
      "correct": 0
    },
    "student": {
      "q": [
        "A room draws 2 kW for 5 hours. How much electrical energy is used (kWh)?",
        "Bilik menggunakan 2 kW selama 5 jam. Berapakah tenaga elektrik digunakan (kWj)?"
      ],
      "answer": 10,
      "unit": [
        "kWh",
        "kWj"
      ],
      "hint": [
        "Energy = power × time. 2 × 5 = 10.",
        "Tenaga = kuasa × masa. 2 × 5 = 10."
      ],
      "tol": 0.05
    },
    "pro": {
      "title": [
        "Design scope & boundary",
        "Skop dan sempadan reka bentuk"
      ],
      "spec": [
        [
          [
            "46.8 × 20.4 m",
            "46.8 × 20.4 m"
          ],
          [
            "Structural grid · design drawing",
            "Grid struktur · lukisan reka bentuk"
          ]
        ],
        [
          [
            "15.6 m",
            "15.6 m"
          ],
          [
            "Maximum canopy height above ground datum · design",
            "Ketinggian kanopi maksimum dari datum tanah · reka bentuk"
          ]
        ]
      ],
      "check": [
        [
          "Confirm current as-built drawings and building energy boundary",
          "Sahkan lukisan siap bina dan sempadan tenaga bangunan"
        ],
        [
          "Request current meter and subsystem inventory",
          "Minta inventori meter dan subsistem semasa"
        ],
        [
          "Reconcile original design with changes made during construction",
          "Selaraskan reka bentuk asal dengan perubahan semasa pembinaan"
        ]
      ],
      "refs": [
        "Architectural tender drawings KD02–KD11 and WS01 (August 2020). Existing model is a drawing-based representation, not a survey.",
        "Lukisan tender seni bina KD02–KD11 dan WS01 (Ogos 2020). Model berdasarkan lukisan, bukan ukur bangunan."
      ]
    }
  },
  {
    "visitor": {
      "title": [
        "Let the building help you save",
        "Biarkan bangunan membantu penjimatan"
      ],
      "lead": [
        "Sunlight gives us light but also heat. Shade helps keep the sun off windows; openings beneath the big roof allow air to move.",
        "Cahaya matahari memberi cahaya tetapi juga haba. Teduhan membantu menghalang matahari pada tingkap; ruang terbuka di bawah bumbung membenarkan udara bergerak."
      ],
      "prompt": [
        "Choose a window condition.",
        "Pilih keadaan tingkap."
      ],
      "options": [
        [
          "Unshaded window",
          "Tingkap tanpa teduhan"
        ],
        [
          "Shaded window",
          "Tingkap berteduh"
        ]
      ],
      "responses": [
        [
          "Direct sunlight can warm the room.",
          "Cahaya matahari langsung boleh memanaskan bilik."
        ],
        [
          "Less direct sun can mean less heat entering the room.",
          "Kurang cahaya matahari langsung boleh mengurangkan haba masuk ke bilik."
        ]
      ],
      "visual": "shade"
    },
    "student": {
      "q": [
        "For the example window (10 m², 500 W/m², SHGC 0.4), what is transmitted solar gain in kW if shading blocks 60%?",
        "Bagi contoh tingkap (10 m², 500 W/m², SHGC 0.4), berapakah haba suria menembusi (kW) jika teduhan menghalang 60%?"
      ],
      "answer": 0.8,
      "unit": [
        "kW",
        "kW"
      ],
      "hint": [
        "10 × 500 × 0.4 × (1 − 0.60) / 1000 = 0.80 kW.",
        "10 × 500 × 0.4 × (1 − 0.60) / 1000 = 0.80 kW."
      ],
      "tol": 0.02
    },
    "pro": {
      "title": [
        "Envelope design review",
        "Semakan reka bentuk sampul bangunan"
      ],
      "spec": [
        [
          [
            "North / south",
            "Utara / selatan"
          ],
          [
            "Long elevation orientation · project documents",
            "Orientasi fasad panjang · dokumen projek"
          ]
        ],
        [
          [
            "Raised canopy",
            "Kanopi ditinggikan"
          ],
          [
            "Open terrace and shading · design geometry",
            "Teres terbuka dan teduhan · geometri reka bentuk"
          ]
        ]
      ],
      "check": [
        [
          "Request glazing SHGC, visible transmittance and as-built shading details",
          "Minta SHGC kaca, ketelusan cahaya dan butiran teduhan siap bina"
        ],
        [
          "Review daylight measurements and lighting control strategy",
          "Semak ukuran cahaya siang dan strategi kawalan pencahayaan"
        ],
        [
          "Assess actual ventilation and thermal comfort with representative weather",
          "Nilai pengudaraan dan keselesaan terma sebenar dengan cuaca yang mewakili"
        ]
      ],
      "refs": [
        "Wall section WS01 and roof section KD08. No daylight simulation, airflow study or measured lux is supplied.",
        "Keratan dinding WS01 dan bumbung KD08. Tiada simulasi cahaya siang, kajian aliran udara atau lux terukur dibekalkan."
      ]
    }
  },
  {
    "visitor": {
      "title": [
        "The ceiling that cools",
        "Siling yang menyejukkan"
      ],
      "lead": [
        "Hidden pipes carry water through the concrete ceiling. Heat moves from the room into the cooler slab, then leaves with the water.",
        "Paip tersembunyi membawa air melalui siling konkrit. Haba bergerak dari ruang ke papak lebih sejuk, kemudian dibawa keluar oleh air."
      ],
      "prompt": [
        "Reveal the hidden pipes.",
        "Dedahkan paip tersembunyi."
      ],
      "options": [
        [
          "Ceiling surface",
          "Permukaan siling"
        ],
        [
          "X-ray view",
          "Pandangan sinar-X"
        ]
      ],
      "responses": [
        [
          "The pipes are hidden in the slab.",
          "Paip tersembunyi dalam papak."
        ],
        [
          "Blue lines show the conceptual water circuit; heat flows toward the cooled slab.",
          "Garis biru menunjukkan litar air konseptual; haba mengalir ke papak sejuk."
        ]
      ],
      "visual": "tabs"
    },
    "student": {
      "q": [
        "At 9 L/min and a 4 K rise, calculate water-side heat duty in kW (density 1 kg/L, cp = 4.186 kJ/kg·K).",
        "Pada 9 L/min dan kenaikan 4 K, kira beban haba sisi air dalam kW (ketumpatan 1 kg/L, cp = 4.186 kJ/kg·K)."
      ],
      "answer": 2.5116,
      "unit": [
        "kW thermal",
        "kW terma"
      ],
      "hint": [
        "(9/60) × 4.186 × 4 = 2.5116 kW.",
        "(9/60) × 4.186 × 4 = 2.5116 kW."
      ],
      "tol": 0.03
    },
    "pro": {
      "title": [
        "TABS performance review",
        "Semakan prestasi TABS"
      ],
      "spec": [
        [
          [
            "Water-side duty",
            "Beban sisi air"
          ],
          [
            "Flow, temperature rise and specific heat · calculation basis",
            "Aliran, kenaikan suhu dan haba tentu · asas pengiraan"
          ]
        ],
        [
          [
            "Thermal mass",
            "Jisim terma"
          ],
          [
            "Slab response differs from instantaneous room heat transfer",
            "Tindak balas papak berbeza daripada pemindahan haba ruang seketika"
          ]
        ]
      ],
      "check": [
        [
          "Obtain as-built loop layout, design flow and supply/return temperatures",
          "Dapatkan susun atur gelung siap bina, aliran reka bentuk dan suhu bekalan/balik"
        ],
        [
          "Review condensation prevention and latent-load management with the HVAC team",
          "Semak pencegahan kondensasi dan pengurusan beban pendam bersama pasukan HVAC"
        ],
        [
          "Verify water-side duty alongside plant electricity and indoor conditions",
          "Sahkan beban sisi air bersama elektrik loji dan keadaan dalaman"
        ]
      ],
      "refs": [
        "Project presentation and construction photograph in Station 02. Actual pipe routes, cooling capacity and operating setpoints have not been verified.",
        "Pembentangan projek dan foto pembinaan Stesen 02. Laluan paip sebenar, kapasiti penyejukan dan tetapan operasi belum disahkan."
      ]
    }
  },
  {
    "visitor": {
      "title": [
        "Sunlight becomes electricity",
        "Cahaya matahari menjadi elektrik"
      ],
      "lead": [
        "The roof makes electricity and gives shade. Even the printed sign and the semi-transparent staircase glazing produce power!",
        "Bumbung menjana elektrik dan memberi teduhan. Papan tanda bercetak serta kaca tangga separa telus juga menjana elektrik!"
      ],
      "prompt": [
        "Choose the weather.",
        "Pilih keadaan cuaca."
      ],
      "options": [
        [
          "Bright sun",
          "Matahari terang"
        ],
        [
          "Cloudy",
          "Mendung"
        ],
        [
          "Night",
          "Malam"
        ]
      ],
      "responses": [
        [
          "More sunlight usually means more PV output.",
          "Lebih cahaya matahari biasanya bermakna lebih keluaran PV."
        ],
        [
          "Clouds reduce available sunlight; the panels can still generate electricity.",
          "Awan mengurangkan cahaya tersedia; panel masih boleh menjana elektrik."
        ],
        [
          "No sunlight means no solar generation.",
          "Tiada cahaya matahari bermakna tiada penjanaan suria."
        ]
      ],
      "visual": "pv"
    },
    "student": {
      "q": [
        "The 8.9 kWp vertical façade receives 600 W/m². Estimate ideal DC power at fixed STC cell temperature and without losses.",
        "Fasad menegak 8.9 kWp menerima 600 W/m². Anggar kuasa AT ideal pada suhu sel STC tetap tanpa kehilangan."
      ],
      "answer": 5.34,
      "unit": [
        "kW",
        "kW"
      ],
      "hint": [
        "8.9 × 600 / 1000 = 5.34 kW.",
        "8.9 × 600 / 1000 = 5.34 kW."
      ],
      "tol": 0.02
    },
    "pro": {
      "title": [
        "Three-array PV design",
        "Reka bentuk tiga tatasusunan PV"
      ],
      "spec": [
        [
          [
            "167.6 kWp",
            "167.6 kWp"
          ],
          [
            "Roof canopy · 453 modules",
            "Kanopi bumbung · 453 modul"
          ]
        ],
        [
          [
            "4.5 kWp",
            "4.5 kWp"
          ],
          [
            "Printed façade · 18 modules",
            "Fasad bercetak · 18 modul"
          ]
        ],
        [
          [
            "8.9 kWp",
            "8.9 kWp"
          ],
          [
            "Vertical BIPV · 24 modules · 14% reported VLT",
            "BIPV menegak · 24 modul · 14% VLT dilaporkan"
          ]
        ],
        [
          [
            "181 kWp",
            "181 kWp"
          ],
          [
            "495 modules, combined reported design capacity",
            "495 modul, jumlah kapasiti reka bentuk dilaporkan"
          ]
        ]
      ],
      "check": [
        [
          "Confirm all three installed module and inverter schedules against the reported 181 kWp total",
          "Sahkan semua jadual modul dan penyongsang terpasang bagi tiga tatasusunan berbanding jumlah 181 kWp"
        ],
        [
          "Confirm actual array azimuths, tilts, shading, optical properties and module data",
          "Sahkan azimut, kecondongan, teduhan, sifat optik dan data modul sebenar"
        ],
        [
          "Request separate inverter yields and plane-of-array irradiance",
          "Minta hasil penyongsang berasingan dan sinaran pada satah tatasusunan"
        ]
      ],
      "refs": [
        "UniKL brochure The 1st NET ZERO+ BUILDING_LATEST III, p. 2; KD08/KD11; drawing-based model. Capacities are documented design values; no measured generation.",
        "Brosur UniKL The 1st NET ZERO+ BUILDING_LATEST III, ms. 2; KD08/KD11; model berdasarkan lukisan. Kapasiti ialah nilai reka bentuk; tiada penjanaan terukur."
      ]
    }
  },
  {
    "visitor": {
      "title": [
        "Save sunshine for later",
        "Simpan cahaya matahari untuk kemudian"
      ],
      "lead": [
        "Stored energy can help meet demand after sunset. Storage does not create energy and has losses.",
        "Tenaga tersimpan boleh membantu memenuhi permintaan selepas matahari terbenam. Simpanan tidak mencipta tenaga dan mengalami kehilangan."
      ],
      "prompt": [
        "When could storage help?",
        "Bilakah simpanan boleh membantu?"
      ],
      "options": [
        [
          "Sunny afternoon",
          "Petang cerah"
        ],
        [
          "After sunset",
          "Selepas matahari terbenam"
        ],
        [
          "Empty battery",
          "Bateri kosong"
        ]
      ],
      "responses": [
        [
          "Surplus solar energy may charge the battery or run the chiller to store cooling.",
          "Lebihan tenaga suria boleh mengecas bateri atau mengendalikan penyejuk bagi menyimpan penyejukan."
        ],
        [
          "Energy stored earlier may serve demand, subject to usable capacity.",
          "Tenaga tersimpan lebih awal boleh memenuhi permintaan, tertakluk pada kapasiti boleh guna."
        ],
        [
          "A depleted battery cannot supply further energy until charged.",
          "Bateri habis tidak boleh membekalkan tenaga lagi sehingga dicas."
        ]
      ],
      "visual": "storage"
    },
    "student": {
      "q": [
        "An illustrative 384 kWh battery moves from 25% to 75% SOC. How much stored electrical energy increases, ignoring losses?",
        "Bateri ilustrasi 384 kWh berubah daripada 25% kepada 75% SOC. Berapa pertambahan tenaga elektrik tersimpan tanpa kehilangan?"
      ],
      "answer": 192,
      "unit": [
        "kWh",
        "kWh"
      ],
      "hint": [
        "384 × (0.75 − 0.25) = 192 kWh.",
        "384 × (0.75 − 0.25) = 192 kWh."
      ],
      "tol": 0.05
    },
    "pro": {
      "title": [
        "Electrical and thermal storage design review",
        "Semakan reka bentuk simpanan elektrik dan terma"
      ],
      "spec": [
        [
          [
            "384 kWh",
            "384 kWh"
          ],
          [
            "Reported electrical storage design capacity",
            "Kapasiti reka bentuk simpanan elektrik dilaporkan"
          ]
        ],
        [
          [
            "150 kWhₜₕ",
            "150 kWhₜₕ"
          ],
          [
            "Reported thermal storage design capacity",
            "Kapasiti reka bentuk simpanan terma dilaporkan"
          ]
        ],
        [
          [
            "24-hour",
            "24-hour"
          ],
          [
            "Illustrative energy coordination, not live control",
            "Penyelarasan tenaga ilustrasi, bukan kawalan langsung"
          ]
        ]
      ],
      "check": [
        [
          "Confirm battery usable capacity, chemistry, SOC limits and power ratings",
          "Sahkan kapasiti bateri boleh guna, kimia, had SOC dan kadar kuasa"
        ],
        [
          "Confirm thermal tank geometry, usable temperature range and heat losses",
          "Sahkan geometri tangki terma, julat suhu boleh guna dan kehilangan haba"
        ],
        [
          "Request meter boundaries, controls sequences and approved grid operating limits",
          "Minta sempadan meter, jujukan kawalan dan had operasi grid diluluskan"
        ]
      ],
      "refs": [
        "UniKL Akram presentation, energy systems diagram, PDF p. 4; latest brochure p. 2. Design capacities, no live BMS or storage performance.",
        "Pembentangan Akram UniKL, rajah sistem tenaga, PDF ms. 4; brosur terkini ms. 2. Kapasiti reka bentuk, tiada BMS langsung atau prestasi simpanan."
      ]
    }
  },
  {
    "visitor": {
      "title": [
        "Every raindrop counts",
        "Setiap titis hujan berharga"
      ],
      "lead": [
        "Rainwater can replace some treated mains water for non-drinking uses. When the tank is full, excess water overflows.",
        "Air hujan boleh menggantikan sebahagian air terawat untuk kegunaan bukan minuman. Apabila tangki penuh, air berlebihan melimpah."
      ],
      "prompt": [
        "What happens to water on the roof?",
        "Apakah berlaku kepada air di bumbung?"
      ],
      "options": [
        [
          "First rainfall",
          "Hujan awal"
        ],
        [
          "Continued rainfall",
          "Hujan berterusan"
        ],
        [
          "Tank full",
          "Tangki penuh"
        ]
      ],
      "responses": [
        [
          "Where a first-flush diverter is installed, initial dirty runoff is diverted away from storage. The SELL arrangement requires confirmation.",
          "Jika alat pengalihan siraman awal dipasang, aliran awal yang kotor dialihkan daripada simpanan. Susunan SELL perlu disahkan."
        ],
        [
          "Relatively cleaner runoff can enter the tank for non-potable reuse. Treatment may still be needed.",
          "Aliran yang lebih bersih boleh memasuki tangki untuk guna semula bukan minuman. Rawatan mungkin masih diperlukan."
        ],
        [
          "Additional runoff overflows; stored water can later supply selected uses.",
          "Larian tambahan melimpah; air tersimpan boleh membekalkan kegunaan terpilih kemudian."
        ]
      ],
      "visual": "water"
    },
    "student": {
      "q": [
        "Assume a 100 m² catchment, 10 mm storm, runoff coefficient 0.8 and 50 L first-flush diversion. How much water reaches the tank before overflow?",
        "Andaikan tadahan 100 m², hujan 10 mm, pekali larian 0.8 dan pengalihan awal 50 L. Berapa air memasuki tangki sebelum limpahan?"
      ],
      "answer": 750,
      "unit": [
        "L",
        "L"
      ],
      "hint": [
        "100 × 10 × 0.8 − 50 = 750 L.",
        "100 × 10 × 0.8 − 50 = 750 L."
      ],
      "tol": 1
    },
    "pro": {
      "title": [
        "Rainwater system evidence review",
        "Semakan bukti sistem air hujan"
      ],
      "spec": [
        [
          [
            "1",
            "1"
          ],
          [
            "Observed storage tank",
            "Tangki simpanan diperhatikan"
          ]
        ],
        [
          [
            "1",
            "1"
          ],
          [
            "Observed outdoor tap",
            "Pili luar diperhatikan"
          ]
        ],
        [
          [
            "≈30%",
            "≈30%"
          ],
          [
            "Potable-water reduction design claim; not measured",
            "Tuntutan reka bentuk pengurangan air boleh diminum; bukan terukur"
          ]
        ]
      ],
      "check": [
        [
          "Confirm catchment area, runoff coefficient, first-flush arrangement and tank capacity",
          "Sahkan luas tadahan, pekali larian, susunan siraman awal dan kapasiti tangki"
        ],
        [
          "Review treatment, non-potable distribution and backflow separation",
          "Semak rawatan, agihan bukan minuman dan pengasingan aliran balik"
        ],
        [
          "Request rainfall and metered mains and harvested-water usage to validate savings",
          "Minta data hujan dan penggunaan air paip serta air tuaian bermeter bagi mengesahkan penjimatan"
        ]
      ],
      "refs": [
        "Site photographs and operator clarification, December 2026; The 1st NET ZERO+ BUILDING brochure p. 2 (design). Actual tank capacity, rainfall and water consumption are not verified.",
        "Foto tapak dan penjelasan pengendali, Disember 2026; brosur The 1st NET ZERO+ BUILDING ms. 2 (reka bentuk). Kapasiti tangki sebenar, hujan dan penggunaan air belum disahkan."
      ]
    }
  },
  {
    "visitor": {
      "title": [
        "What does net zero mean?",
        "Apakah maksud sifar bersih?"
      ],
      "lead": [
        "The design aims to produce more solar energy than the building uses over a year. It can still need grid electricity when there is no sun.",
        "Reka bentuk menyasarkan lebih banyak tenaga suria daripada penggunaan setahun. Bangunan masih boleh memerlukan elektrik grid ketika tiada matahari."
      ],
      "prompt": [
        "Does annual surplus mean the building never uses grid electricity?",
        "Adakah lebihan tahunan bermaksud bangunan tidak pernah menggunakan elektrik grid?"
      ],
      "options": [
        [
          "Yes",
          "Ya"
        ],
        [
          "No",
          "Tidak"
        ]
      ],
      "responses": [
        [
          "Think about night-time and cloudy periods.",
          "Fikirkan waktu malam dan tempoh mendung."
        ],
        [
          "Correct. Annual energy balance and instantaneous power balance are different.",
          "Betul. Imbangan tenaga tahunan dan imbangan kuasa seketika adalah berbeza."
        ]
      ],
      "correct": 1,
      "visual": "balance"
    },
    "student": {
      "q": [
        "If generation is 220 MWh/year and hypothetical demand rises to 150 MWh/year, what is the annual difference (MWh/year)?",
        "Jika penjanaan 220 MWj/tahun dan permintaan hipotesis meningkat kepada 150 MWj/tahun, berapakah perbezaan tahunan (MWj/tahun)?"
      ],
      "answer": 70,
      "unit": [
        "MWh/year",
        "MWj/tahun"
      ],
      "hint": [
        "220 − 150 = +70 MWh/year. This is not an export measurement.",
        "220 − 150 = +70 MWj/tahun. Ini bukan ukuran eksport."
      ],
      "tol": 0.1
    },
    "pro": {
      "title": [
        "Energy balance verification",
        "Pengesahan imbangan tenaga"
      ],
      "spec": [
        [
          [
            "220 MWh/yr",
            "220 MWj/tahun"
          ],
          [
            "Reported design generation estimate",
            "Anggaran penjanaan reka bentuk dilaporkan"
          ]
        ],
        [
          [
            "106 MWh/yr",
            "106 MWj/tahun"
          ],
          [
            "Reported design consumption estimate",
            "Anggaran penggunaan reka bentuk dilaporkan"
          ]
        ],
        [
          [
            "+114 MWh/yr",
            "+114 MWj/tahun"
          ],
          [
            "Arithmetic design difference only",
            "Perbezaan aritmetik reka bentuk sahaja"
          ]
        ]
      ],
      "check": [
        [
          "Agree definition, meter boundary and annual reporting period",
          "Persetujui takrif, sempadan meter dan tempoh pelaporan tahunan"
        ],
        [
          "Obtain validated import/export and on-site generation interval data",
          "Dapatkan data sela import/eksport dan penjanaan di tapak yang disahkan"
        ],
        [
          "Check missing intervals, data quality and consumption reconciliation after BMS is stable",
          "Semak sela hilang, kualiti data dan penyelarasan penggunaan selepas BMS stabil"
        ]
      ],
      "refs": [
        "UniKL reported annual design estimates. BMS is disconnected from this tour: operational net zero, export and savings are not verified.",
        "Anggaran reka bentuk tahunan UniKL. BMS tidak disambungkan ke lawatan ini: sifar bersih operasi, eksport dan penjimatan belum disahkan."
      ]
    }
  }
];
