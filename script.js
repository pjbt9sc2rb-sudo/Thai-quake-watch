(() => {

    // =====================================
    // ELEMENT SELECTOR
    // =====================================

    const $ = id => document.getElementById(id);


    // =====================================
    // MAP CONFIGURATION
    // =====================================

    const map = L.map('map').setView([15.2, 101.0], 5);


    L.tileLayer(
        'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        {
            maxZoom: 18,

            attribution: '&copy; OpenStreetMap contributors'

        }
    ).addTo(map);


    const markerLayer = L.layerGroup().addTo(map);


    // =====================================
    // THAILAND AREA
    // =====================================

    const bounds = {

        minLat: 5.0,

        maxLat: 21.5,

        minLon: 97.0,

        maxLon: 106.5

    };


    // =====================================
    // DATA STORAGE
    // =====================================

    let records = [];


    // =====================================
    // EARTHQUAKE COLORS
    // =====================================

    function colorFor(magnitude) {

        if (magnitude >= 5) {

            return '#d94141';

        }

        if (magnitude >= 4) {

            return '#e4772d';

        }

        if (magnitude >= 3) {

            return '#d69a16';

        }

        return '#198754';

    }


    // =====================================
    // HTML SECURITY
    // =====================================

    function escapeHTML(value) {

        return String(value ?? '').replace(
            /[&<>"']/g,

            character => ({

                '&': '&amp;',

                '<': '&lt;',

                '>': '&gt;',

                '"': '&quot;',

                "'": '&#39;'

            })[character]

        );

    }


    // =====================================
    // TIME FORMAT
    // =====================================

    function timeText(milliseconds) {

        return new Date(milliseconds).toLocaleString(
            'th-TH',

            {

                dateStyle: 'medium',

                timeStyle: 'short',

                timeZone: 'Asia/Bangkok'

            }

        );

    }


    // =====================================
    // STATUS MESSAGE
    // =====================================

    function setStatus(text, type = '') {

        $('statusText').textContent = text;

        $('statusDot').className =

            'status-dot' + (type ? ' ' + type : '');

    }


    // =====================================
    // DISPLAY EARTHQUAKE DATA
    // =====================================

    function draw() {

        const minMag = Number(
            $('minMag').value
        );


        const search = $('placeSearch')
            .value
            .trim()
            .toLowerCase();


        const shown = records.filter(event => {

            return (

                event.mag >= minMag &&

                event.place.toLowerCase().includes(search)

            );

        });


        // CLEAR OLD MARKERS

        markerLayer.clearLayers();


        // CREATE NEW MARKERS

        shown.forEach(event => {

            const color = colorFor(event.mag);


            const marker = L.circleMarker(

                [event.lat, event.lon],

                {

                    radius: Math.max(

                        6,

                        Math.min(

                            17,

                            5 + event.mag * 1.35

                        )

                    ),

                    color: color,

                    fillColor: color,

                    fillOpacity: 0.78,

                    weight: 2

                }

            );


            // POPUP INFORMATION

            marker.bindPopup(

                `

                <b>

                    แผ่นดินไหวขนาด

                    ${event.mag.toFixed(1)}

                </b>

                <br>

                พื้นที่:

                ${escapeHTML(event.place)}

                <br>

                ความลึก:

                ${
                    event.depth == null

                    ? 'ไม่ระบุ'

                    : event.depth.toFixed(1) + ' กม.'

                }

                <br>

                เวลา:

                ${timeText(event.time)}

                <br>

                <a

                    href="${escapeHTML(event.url)}"

                    target="_blank"

                    rel="noopener"

                >

                    ดูข้อมูลต้นทาง

                </a>

                `

            );


            marker.addTo(markerLayer);

        });


        // =====================================
        // UPDATE STATISTICS
        // =====================================

        $('totalCount').textContent =

            shown.length.toLocaleString('th-TH');


        $('maxMag').textContent = shown.length

            ? Math.max(

                ...shown.map(event => event.mag)

            ).toFixed(1)

            : '—';


        const oneDay = Date.now() - 86400000;


        $('dayCount').textContent = records.filter(

            event => event.time >= oneDay

        ).length.toLocaleString('th-TH');


        // =====================================
        // EVENT LIST
        // =====================================

        const list = $('eventList');


        if (!shown.length) {

            list.innerHTML = `

                <div class="empty">

                    ไม่พบเหตุการณ์ตามตัวกรองที่เลือก

                    ในช่วงเวลานี้

                </div>

            `;

            return;

        }


        list.innerHTML = shown

            .slice(0, 18)

            .map(event => `

                <article class="event">

                    <div

                        class="mag"

                        style="background:${colorFor(event.mag)}"

                    >

                        ${event.mag.toFixed(1)}

                    </div>


                    <div>

                        <h3>

                            ${escapeHTML(event.place)}

                        </h3>


                        <p>

                            🕒 ${timeText(event.time)}

                        </p>


                        <p>

                            ความลึก:

                            ${
                                event.depth == null

                                ? 'ไม่ระบุ'

                                : event.depth.toFixed(1) + ' กม.'

                            }

                        </p>


                        <button

                            class="btn btn-soft"

                            data-lat="${event.lat}"

                            data-lon="${event.lon}"

                        >

                            ดูบนแผนที่

                        </button>

                    </div>

                </article>

            `)

            .join('');


        // =====================================
        // MAP BUTTON
        // =====================================

        list.querySelectorAll(

            'button[data-lat]'

        ).forEach(button => {

            button.addEventListener('click', () => {

                const lat = Number(
                    button.dataset.lat
                );

                const lon = Number(
                    button.dataset.lon
                );


                map.setView(

                    [lat, lon],

                    8

                );


                markerLayer.eachLayer(layer => {

                    const position = layer.getLatLng();


                    if (

                        Math.abs(position.lat - lat) < 0.00001 &&

                        Math.abs(position.lng - lon) < 0.00001

                    ) {

                        layer.openPopup();

                    }

                });


                $('map').scrollIntoView({

                    behavior: 'smooth',

                    block: 'center'

                });

            });

        });

    }



    // =====================================
    // LOAD REAL EARTHQUAKE DATA
    // =====================================

    async function load() {

        const period = Number(
            $('period').value
        );


        const start = new Date(

            Date.now() - period * 86400000

        ).toISOString();


        const end = new Date().toISOString();


        // USGS EARTHQUAKE API

        const url =

            'https://earthquake.usgs.gov/fdsnws/event/1/query?' +

            'format=geojson' +

            '&starttime=' + encodeURIComponent(start) +

            '&endtime=' + encodeURIComponent(end) +

            '&minlatitude=' + bounds.minLat +

            '&maxlatitude=' + bounds.maxLat +

            '&minlongitude=' + bounds.minLon +

            '&maxlongitude=' + bounds.maxLon +

            '&orderby=time';


        $('refreshBtn').disabled = true;

        $('refreshBtn').textContent = 'กำลังโหลด...';


        setStatus(

            'กำลังดึงข้อมูลเหตุการณ์ล่าสุด...'

        );


        try {

            const response = await fetch(url);


            if (!response.ok) {

                throw new Error(

                    'HTTP ' + response.status

                );

            }


            const data = await response.json();


            // CONVERT DATA

            records = (data.features || [])

                .map(feature => {

                    const coordinates =

                        feature.geometry?.coordinates || [];


                    const properties =

                        feature.properties || {};


                    return {

                        lon: Number(coordinates[0]),

                        lat: Number(coordinates[1]),

                        depth: Number.isFinite(

                            Number(coordinates[2])

                        )

                            ? Number(coordinates[2])

                            : null,

                        mag: Number(properties.mag),

                        place: properties.place ||

                            'ไม่ระบุพื้นที่',

                        time: Number(properties.time),

                        url: properties.url ||

                            'https://earthquake.usgs.gov/earthquakes/map/'

                    };

                })


                // FILTER INVALID DATA

                .filter(event => {

                    return (

                        Number.isFinite(event.lat) &&

                        Number.isFinite(event.lon) &&

                        Number.isFinite(event.mag) &&

                        Number.isFinite(event.time) &&

                        event.lat >= bounds.minLat &&

                        event.lat <= bounds.maxLat &&

                        event.lon >= bounds.minLon &&

                        event.lon <= bounds.maxLon

                    );

                })


                // SORT NEWEST FIRST

                .sort((a, b) => {

                    return b.time - a.time;

                });


            $('sourceName').textContent = 'USGS';


            // DISPLAY DATA

            draw();


            // SUCCESS STATUS

            setStatus(

                'เชื่อมต่อข้อมูลสำเร็จ',

                'ok'

            );


            $('lastUpdated').textContent =

                'อัปเดตหน้าเว็บ: ' +

                timeText(Date.now()) +

                ' • ตรวจสอบซ้ำทุก 5 นาที';


        }

        catch (error) {


            // ERROR STATUS

            setStatus(

                'ไม่สามารถโหลดข้อมูลได้ กรุณาลองใหม่',

                'err'

            );


            $('eventList').innerHTML = `

                <div class="empty">

                    เชื่อมต่อแหล่งข้อมูลไม่สำเร็จ

                    โปรดตรวจสอบอินเทอร์เน็ต

                    หรือดูข้อมูลโดยตรงจากเว็บไซต์

                    กรมอุตุนิยมวิทยา

                </div>

            `;


            $('sourceName').textContent = 'ขัดข้อง';


            $('lastUpdated').textContent =

                'ข้อผิดพลาด: ' + escapeHTML(error.message);

        }


        finally {

            $('refreshBtn').disabled = false;

            $('refreshBtn').textContent =

                '↻ อัปเดตข้อมูล';

        }

    }



    // =====================================
    // REFRESH BUTTON
    // =====================================

    $('refreshBtn').addEventListener(

        'click',

        load

    );



    // =====================================
    // TIME FILTER
    // =====================================

    $('period').addEventListener(

        'change',

        load

    );



    // =====================================
    // MAGNITUDE FILTER
    // =====================================

    $('minMag').addEventListener(

        'change',

        draw

    );



    // =====================================
    // SEARCH AREA
    // =====================================

    $('placeSearch').addEventListener(

        'input',

        draw

    );



    // =====================================
    // MOBILE MENU
    // =====================================

    $('menuBtn').addEventListener(

        'click',

        () => {

            $('navlinks').classList.toggle('open');

        }

    );


    document.querySelectorAll(

        '.navlinks a'

    ).forEach(link => {

        link.addEventListener('click', () => {

            $('navlinks').classList.remove('open');

        });

    });



    // =====================================
    // INITIAL LOAD
    // =====================================

    load();



    // =====================================
    // AUTO REFRESH EVERY 5 MINUTES
    // =====================================

    setInterval(

        load,

        300000

    );


})();
