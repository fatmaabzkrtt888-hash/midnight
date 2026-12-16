
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $ = id => document.getElementById(id);

/* OYUN AYARLARI */

let state = "menu";
let mission = 0;
let remainingTime = 600;
let flashlightMode = 1;
let clueFound = false;
let yaw = 0;
let pitch = 0;
let lastTime = performance.now();

const keys = {};
const obstacles = [];
const stations = [];

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080f20);
scene.fog = new THREE.FogExp2(0x080f20, 0.017);

const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    250
);

const renderer = new THREE.WebGLRenderer({
    antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.3;

$('game-container').appendChild(renderer.domElement);

/* ÖZGÜN DOKULAR */

function createTexture(base, detail) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;

    const ctx = canvas.getContext('2d');

    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 6000; i++) {
        ctx.globalAlpha = Math.random() * 0.15;
        ctx.fillStyle = detail;

        ctx.fillRect(
            Math.random() * 256,
            Math.random() * 256,
            1 + Math.random() * 3,
            1 + Math.random() * 3
        );
    }

    const texture = new THREE.CanvasTexture(canvas);

    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;

    return texture;
}

const groundTexture = createTexture('#333a43', '#77818b');
groundTexture.repeat.set(30, 30);

const wallTexture = createTexture('#727984', '#1f2730');
const woodTexture = createTexture('#73533b', '#2c2018');
const grassTexture = createTexture('#263e32', '#93a76a');

const groundMaterial = new THREE.MeshStandardMaterial({
    map: groundTexture,
    roughness: 0.95
});

const wallMaterial = new THREE.MeshStandardMaterial({
    map: wallTexture,
    roughness: 0.85
});

const woodMaterial = new THREE.MeshStandardMaterial({
    map: woodTexture,
    roughness: 0.78
});

const grassMaterial = new THREE.MeshStandardMaterial({
    map: grassTexture
});

const metalMaterial = new THREE.MeshStandardMaterial({
    color: 0x202833,
    metalness: 0.6,
    roughness: 0.45
});

const roofMaterial = new THREE.MeshStandardMaterial({
    color: 0x293443
});

/* ÜÇ BOYUTLU NESNELER */

function box(x, y, z, w, h, d, material, solid = false) {
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    scene.add(mesh);

    if (solid) {
        obstacles.push({
            minX: x - w / 2,
            maxX: x + w / 2,
            minZ: z - d / 2,
            maxZ: z + d / 2
        });
    }

    return mesh;
}

function sphere(x, y, z, radius, material) {
    const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 24, 24),
        material
    );

    mesh.position.set(x, y, z);
    scene.add(mesh);

    return mesh;
}

/* AY IŞIĞI VE GECE ATMOSFERİ */

scene.add(new THREE.HemisphereLight(
    0x9bbcff,
    0x34403c,
    1.3
));

const moonLight = new THREE.DirectionalLight(0xa6bdff, 1.6);

moonLight.position.set(-25, 45, -15);
moonLight.castShadow = true;

moonLight.shadow.mapSize.set(1024, 1024);
moonLight.shadow.camera.left = -40;
moonLight.shadow.camera.right = 40;
moonLight.shadow.camera.top = 40;
moonLight.shadow.camera.bottom = -40;
moonLight.shadow.camera.far = 120;

scene.add(moonLight);

sphere(
    -35, 45, -80, 4,
    new THREE.MeshBasicMaterial({
        color: 0xe3edff,
        fog: false
    })
);

/* YILDIZLAR */

const starPositions = [];

for (let i = 0; i < 700; i++) {
    starPositions.push(
        (Math.random() - 0.5) * 220,
        20 + Math.random() * 80,
        (Math.random() - 0.5) * 220
    );
}

const starGeometry = new THREE.BufferGeometry();

starGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(starPositions, 3)
);

const stars = new THREE.Points(
    starGeometry,
    new THREE.PointsMaterial({
        color: 0xb5c9fa,
        size: 0.15,
        fog: false
    })
);

scene.add(stars);

/* KAMPÜS ZEMİNİ */

const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(150, 150),
    groundMaterial
);

ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;

scene.add(ground);

const pathMaterial = new THREE.MeshStandardMaterial({
    color: 0x697482
});

box(0, 0.025, 0, 7, 0.05, 60, pathMaterial);
box(0, 0.025, 7, 58, 0.05, 5, pathMaterial);

for (const x of [-26, 26]) {
    box(x, 0.03, 15, 14, 0.06, 18, grassMaterial);
}

/* KAMPÜS DUVARLARI */

box(-38, 1.3, -2, 0.6, 2.6, 68, wallMaterial, true);
box(38, 1.3, -2, 0.6, 2.6, 68, wallMaterial, true);

box(0, 1.3, -36, 76, 2.6, 0.6, wallMaterial, true);

box(-20, 1.3, 32, 36, 2.6, 0.6, wallMaterial, true);
box(20, 1.3, 32, 36, 2.6, 0.6, wallMaterial, true);

/* TABELALAR */

function sign(text, x, y, z, width, height, color = '#dcf0ff') {
    const canvas = document.createElement('canvas');

    canvas.width = 1024;
    canvas.height = 256;

    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#101927';
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = '#718da9';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, 1000, 232);

    ctx.fillStyle = color;
    ctx.font = 'bold 72px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 512, 128, 950);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        new THREE.MeshBasicMaterial({
            map: texture,
            side: THREE.DoubleSide
        })
    );

    mesh.position.set(x, y, z);
    scene.add(mesh);

    return mesh;
}

/* BİNALAR */

function building(name, x, z) {
    const w = 16;
    const d = 12;
    const h = 5;

    box(x, 0.05, z, w, 0.1, d, pathMaterial);

    // Arka duvar
    box(x, h / 2, z - d / 2, w, h, 0.4, wallMaterial, true);

    // Yan duvarlar
    box(x - w / 2, h / 2, z, 0.4, h, d, wallMaterial, true);
    box(x + w / 2, h / 2, z, 0.4, h, d, wallMaterial, true);

    // Giriş boşluğu bulunan ön duvar
    box(x - 4.85, h / 2, z + d / 2, 6.3, h, 0.4, wallMaterial, true);
    box(x + 4.85, h / 2, z + d / 2, 6.3, h, 0.4, wallMaterial, true);

    box(x, 4.1, z + d / 2, 3.4, 1.8, 0.4, wallMaterial);

    // Çatı
    box(x, 5.2, z, 16.8, 0.4, 12.8, roofMaterial);
    box(x, 5.5, z + 6.1, 17, 0.35, 0.5, metalMaterial);

    // Bina tabelası
    sign(name, x, 4.1, z + 6.25, 8, 1.1);

    // Pencereler
    const glass = new THREE.MeshStandardMaterial({
        color: 0x354b64,
        emissive: 0x19283b,
        emissiveIntensity: 1
    });

    for (const offset of [-6, -3.4, 3.4, 6]) {
        box(x + offset, 2.3, z + 6.23, 1.8, 2.1, 0.1, metalMaterial);
        box(x + offset, 2.3, z + 6.3, 1.5, 1.8, 0.08, glass);
    }

    // İç mekân ışığı
    const light = new THREE.PointLight(0x90b6ff, 12, 17);

    light.position.set(x, 4.5, z);
    scene.add(light);
}

/* ÜÇ GÖREV BİNASI */

building('KÜTÜPHANE', -17, -3);
building('ELEKTRİK ODASI', 17, -3);
building('GÜVENLİK', 0, -23);

/* AĞAÇLAR */

function tree(x, z) {
    box(x, 1.4, z, 0.45, 2.8, 0.45, woodMaterial, true);

    const foliage = new THREE.Mesh(
        new THREE.ConeGeometry(1.9, 4, 9),
        new THREE.MeshStandardMaterial({
            color: 0x18392f,
            roughness: 1
        })
    );

    foliage.position.set(x, 3.5, z);
    foliage.castShadow = true;

    scene.add(foliage);
}

for (const x of [-30, 30]) {
    for (const z of [-28, -18, -8, 12, 23]) {
        tree(x, z);
    }
}

tree(-11, 17);
tree(11, 17);
tree(-12, -15);
tree(12, -15);

/* SOKAK LAMBALARI */

const lampLights = [];

function lamp(x, z) {
    box(x, 2.4, z, 0.16, 4.8, 0.16, metalMaterial);

    box(x, 4.75, z, 0.65, 0.2, 0.8, metalMaterial);

    sphere(
        x, 4.6, z, 0.19,
        new THREE.MeshBasicMaterial({
            color: 0xf4bd72
        })
    );

    const light = new THREE.PointLight(
        0xffbd72,
        7,
        16,
        2
    );

    light.position.set(x, 4.5, z);

    scene.add(light);
    lampLights.push(light);
}

for (const x of [-5, 5]) {
    for (const z of [-13, 4, 19]) {
        lamp(x, z);
    }
}

/* BANKLAR */

function bench(x, z) {
    box(x, 0.6, z, 2.5, 0.2, 0.8, woodMaterial, true);
    box(x, 1.1, z - 0.35, 2.5, 0.8, 0.15, woodMaterial);

    box(x - 0.9, 0.3, z, 0.15, 0.6, 0.6, metalMaterial);
    box(x + 0.9, 0.3, z, 0.15, 0.6, 0.6, metalMaterial);
}

bench(-7, 14);
bench(7, 14);

/* KÜTÜPHANE MOBİLYALARI */

function bookshelf(x, z) {
    box(x, 1.5, z, 2.8, 3, 0.7, woodMaterial, true);

    for (let shelf = 0; shelf < 4; shelf++) {
        for (let b = 0; b < 9; b++) {
            const height = 0.28 + Math.random() * 0.20;

            box(
                x - 1.1 + b * 0.25,
                0.35 + shelf * 0.65,
                z + 0.4,
                0.18,
                height,
                0.25,
                new THREE.MeshStandardMaterial({
                    color: new THREE.Color().setHSL(
                        0.04 + Math.random() * 0.55,
                        0.35,
                        0.35
                    )
                })
            );
        }
    }
}

bookshelf(-22, -6.5);
bookshelf(-12, -6.5);
bookshelf(-22, -1);
bookshelf(-12, -1);

/* ÇALIŞMA MASALARI */

function desk(x, z) {
    box(x, 0.9, z, 3, 0.18, 1.4, woodMaterial, true);

    for (const dx of [-1.2, 1.2]) {
        box(x + dx, 0.45, z, 0.16, 0.9, 1.1, metalMaterial);
    }
}

desk(-17, -2);
desk(17, -4);
desk(0, -25);

/* UV GİZLİ MESAJI */

sign(
    'IŞIĞIN ÖTESİNE BAK',
    -17, 3.1, -8.75,
    8, 0.9
);

const uvMessage = sign(
    '0  •  4  •  1  •  7',
    -17, 2, -8.72,
    6, 1.2,
    '#cf8aff'
);

uvMessage.visible = false;

sign('ŞİFRELİ TERMİNAL', -17, 1.65, -1.25, 2.7, 0.55);

/* ELEKTRİK PANELİ */

box(17, 2.25, -8.65, 5.5, 2.8, 0.3, metalMaterial);

const switchMaterials = [
    new THREE.MeshStandardMaterial({
        color: 0x377dff,
        emissive: 0x194bb3
    }),
    new THREE.MeshStandardMaterial({
        color: 0xf5cb42,
        emissive: 0xa08615
    }),
    new THREE.MeshStandardMaterial({
        color: 0xe04155,
        emissive: 0x9e1327
    })
];

for (let i = 0; i < 3; i++) {
    box(
        15.5 + i * 1.5,
        2.25,
        -8.4,
        0.6,
        0.8,
        0.2,
        switchMaterials[i]
    );
}

sign('GÜÇ SİSTEMİ', 17, 3.7, -8.4, 4.5, 0.7);

/* GÜVENLİK ODASI */

const monitorMaterial = new THREE.MeshStandardMaterial({
    color: 0x1b445c,
    emissive: 0x236f9c,
    emissiveIntensity: 0.8
});

for (let i = -1; i <= 1; i++) {
    box(i * 1.05, 1.65, -25, 0.95, 0.65, 0.13, metalMaterial);
    box(i * 1.05, 1.65, -24.91, 0.82, 0.53, 0.05, monitorMaterial);
}

const accessCard = box(
    0, 1.08, -24.55,
    0.45, 0.05, 0.28,
    new THREE.MeshStandardMaterial({
        color: 0x83f8c8,
        emissive: 0x238a61
    })
);

sign('ERİŞİM KARTI', 0, 2.6, -27.8, 4.6, 0.8);

/* ANA ÇIKIŞ KAPISI */

const gateBars = [];

for (let i = -3; i <= 3; i++) {
    gateBars.push(
        box(i * 0.52, 1.5, 31.8, 0.12, 3, 0.16, metalMaterial)
    );
}

box(0, 3, 31.8, 4, 0.2, 0.2, metalMaterial);

const gateSign = sign('ANA ÇIKIŞ', 0, 3.7, 31.55, 4, 0.8);
gateSign.rotation.y = Math.PI;

const gateObstacle = {
    minX: -2.2,
    maxX: 2.2,
    minZ: 31.5,
    maxZ: 32.2
};

obstacles.push(gateObstacle);

/* EL FENERİ */

const flashlight = new THREE.SpotLight(
    0xe1efff,
    100,
    28,
    Math.PI / 7,
    0.6,
    2
);

flashlight.position.set(0.18, -0.15, 0);

const flashlightTarget = new THREE.Object3D();
flashlightTarget.position.set(0, 0, -10);

camera.add(flashlight);
camera.add(flashlightTarget);

flashlight.target = flashlightTarget;

scene.add(camera);

function updateFlashlight() {
    flashlight.visible = flashlightMode !== 0;

    flashlight.color.set(
        flashlightMode === 2 ? 0xa05bff : 0xe1efff
    );

    flashlight.intensity = flashlightMode === 2 ? 75 : 100;

    uvMessage.visible = flashlightMode === 2;

    $('flashlight-status').textContent =
        flashlightMode === 0 ? 'El feneri: Kapalı' :
        flashlightMode === 1 ? 'El feneri: Açık [F]' :
        'UV Işığı: Aktif [Q]';
}

/* GÖREV SİSTEMİ */

const missionTexts = [
    'GÖREV 1: Kütüphaneye git. UV ışığıyla gizli şifreyi bul.',
    'GÖREV 2: Elektrik odasındaki güç sistemini çalıştır.',
    'GÖREV 3: Güvenlik odasından erişim kartını al.',
    'SON GÖREV: Ana çıkış kapısına git!'
];

function updateMission() {
    $('mission').textContent = missionTexts[mission];
    $('inventory').textContent = `Görevler: ${mission} / 3`;
}

function station(x, z, title, action, radius = 3) {
    stations.push({ x, z, title, action, radius });
}

/* BULMACA PENCERESİ */

const puzzle = document.createElement('div');

Object.assign(puzzle.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '200',
    background: 'rgba(3,7,15,.87)',
    display: 'none',
    placeItems: 'center',
    padding: '20px'
});

puzzle.innerHTML = `
    <div style="
        width:min(460px,100%);
        background:#101b2a;
        border:1px solid #6688ae;
        padding:32px;
        text-align:center;
        box-shadow:0 0 60px #000;
    ">
        <h2 id="puzzle-title"></h2>
        <p id="puzzle-content" style="
            color:#b7c8e2;
            margin:25px 0;
            line-height:1.6;
            font-size:19px;
        "></p>
        <div id="puzzle-controls"></div>
        <p id="puzzle-feedback" style="
            color:#f3a9a9;
            min-height:28px;
            margin-top:15px;
        "></p>
        <button id="puzzle-close">GERİ DÖN</button>
    </div>
`;

document.body.appendChild(puzzle);

function closePuzzle() {
    puzzle.style.display = 'none';

    state = 'playing';

    renderer.domElement.requestPointerLock?.();
}

$('puzzle-close').onclick = closePuzzle;

function openPuzzle(title, content) {
    state = 'puzzle';

    document.exitPointerLock?.();

    puzzle.style.display = 'grid';

    $('puzzle-title').textContent = title;
    $('puzzle-content').textContent = content;
    $('puzzle-controls').innerHTML = '';
    $('puzzle-feedback').textContent = '';
}

function message(title, content) {
    openPuzzle(title, content);
}

station(-17, -7, 'Gizli mesajı incele', () => {
    if (flashlightMode !== 2) {
        message(
            'GİZLİ MESAJ',
            'Duvardaki işaretler normal ışık altında görünmüyor. Q tuşuyla UV ışığını aç.'
        );
        return;
    }

    clueFound = true;

    message(
        'ŞİFRE BULUNDU',
        'UV ışığında dört rakam beliriyor: 0 4 1 7. Şifreli terminale geri dön.'
    );
});

station(-17, -0.5, 'Şifreli terminali aç', () => {
    if (mission > 0) {
        message('TERMİNAL', 'Kütüphane görevi tamamlandı.');
        return;
    }

    if (!clueFound) {
        message(
            'TERMİNAL KİLİTLİ',
            'Önce UV ışığıyla kütüphanedeki gizli mesajı incelemelisin.'
        );
        return;
    }

    openPuzzle('ŞİFRELİ TERMİNAL', 'Dört haneli erişim şifresini gir.');

    const input = document.createElement('input');

    input.type = 'text';
    input.maxLength = 4;
    input.inputMode = 'numeric';
    input.placeholder = '0000';

    Object.assign(input.style, {
        width: '180px',
        padding: '14px',
        background: '#070d18',
        border: '1px solid #7596b8',
        color: '#fff',
        fontSize: '30px',
        letterSpacing: '10px',
        textAlign: 'center'
    });

    const submit = document.createElement('button');
    submit.textContent = 'ŞİFREYİ ONAYLA';

    $('puzzle-controls').append(input, submit);

    function verify() {
        if (input.value === '0417') {
            mission = 1;
            updateMission();

            openPuzzle(
                'ERİŞİM ONAYLANDI',
                'Elektrik odasındaki şalterleri sırasıyla MAVİ, SARI ve KIRMIZI olarak çalıştır.'
            );
        } else {
            $('puzzle-feedback').textContent = 'Yanlış şifre. Tekrar dene.';
        }
    }

    submit.onclick = verify;

    input.addEventListener('keydown', event => {
        if (event.key === 'Enter') verify();
    });

    input.focus();
});

/* İKİNCİ GÖREV */

station(17, -7, 'Elektrik panelini incele', () => {
    if (mission === 0) {
        message('PANEL KİLİTLİ', 'Önce kütüphanedeki görevi tamamla.');
        return;
    }

    if (mission > 1) {
        message('GÜÇ AKTİF', 'Elektrik sistemi çalışıyor.');
        return;
    }

    openPuzzle(
        'GÜÇ SİSTEMİ',
        'Kütüphanede bulduğun sıraya göre üç şalteri çalıştır.'
    );

    let sequence = [];

    for (const item of [
        { name: 'MAVİ', color: '#377dff' },
        { name: 'SARI', color: '#bd8d16' },
        { name: 'KIRMIZI', color: '#cf354d' }
    ]) {
        const btn = document.createElement('button');

        btn.textContent = item.name;
        btn.style.borderColor = item.color;
        btn.style.background = item.color + '33';

        btn.onclick = () => {
            sequence.push(item.name);

            $('puzzle-feedback').textContent = sequence.join(' → ');

            if (sequence.length === 3) {
                if (sequence.join(',') === 'MAVİ,SARI,KIRMIZI') {
                    mission = 2;

                    updateMission();

                    lampLights.forEach(light => {
                        light.intensity = 38;
                    });

                    openPuzzle(
                        'ELEKTRİK AKTİF',
                        'Kampüs yeniden aydınlandı. Şimdi güvenlik odasına giderek erişim kartını bul.'
                    );
                } else {
                    sequence = [];

                    $('puzzle-feedback').textContent =
                        'Yanlış sıra! Tekrar dene.';
                }
            }
        };

        $('puzzle-controls').appendChild(btn);
    }
});

/* ÜÇÜNCÜ GÖREV */

station(0, -23.8, 'Erişim kartını al', () => {
    if (mission < 2) {
        message(
            'GÜVENLİK SİSTEMİ KAPALI',
            'Önce kampüsün elektrik sistemini çalıştır.'
        );
        return;
    }

    if (mission === 2) {
        accessCard.visible = false;

        mission = 3;

        updateMission();

        message(
            'ERİŞİM KARTI ALINDI',
            'Bütün görevler tamamlandı. Kampüsün güneyindeki ana çıkış kapısına dön!'
        );
    } else {
        message('KART ALINDI', 'Ana çıkış kapısına git.');
    }
});

/* ÇIKIŞ KAPISI */

station(0, 29.5, 'Ana çıkış kapısını aç', () => {
    if (mission !== 3) {
        message(
            'ÇIKIŞ KİLİTLİ',
            'Kapıyı açmadan önce üç görevi de tamamlamalısın.'
        );
        return;
    }

    gateBars.forEach(bar => {
        bar.visible = false;
    });

    finishGame(true);
});

/* HAREKET VE ÇARPIŞMA */

function canMove(x, z) {
    const radius = 0.3;

    if (x < -37 || x > 37 || z < -35 || z > 31) {
        return false;
    }

    return !obstacles.some(o =>
        x + radius > o.minX &&
        x - radius < o.maxX &&
        z + radius > o.minZ &&
        z - radius < o.maxZ
    );
}

let nearbyStation = null;

function updatePlayer(dt) {
    camera.rotation.order = 'YXZ';

    if (keys.ArrowLeft) yaw += dt * 1.6;
    if (keys.ArrowRight) yaw -= dt * 1.6;

    camera.rotation.set(pitch, yaw, 0);

    const forward =
        (keys.KeyW || keys.ArrowUp ? 1 : 0) -
        (keys.KeyS || keys.ArrowDown ? 1 : 0);

    const side =
        (keys.KeyD ? 1 : 0) -
        (keys.KeyA ? 1 : 0);

    const length = Math.hypot(forward, side) || 1;

    const speed =
    keys.ShiftLeft || keys.ShiftRight ? 12 : 4.5;

    const dx = (
        -Math.sin(yaw) * forward +
        Math.cos(yaw) * side
    ) / length * speed * dt;

    const dz = (
        -Math.cos(yaw) * forward -
        Math.sin(yaw) * side
    ) / length * speed * dt;

    if (canMove(camera.position.x + dx, camera.position.z)) {
        camera.position.x += dx;
    }

    if (canMove(camera.position.x, camera.position.z + dz)) {
        camera.position.z += dz;
    }

    nearbyStation = null;

    let nearest = Infinity;

    for (const target of stations) {
        const distance = Math.hypot(
            camera.position.x - target.x,
            camera.position.z - target.z
        );

        if (distance < target.radius && distance < nearest) {
            nearbyStation = target;
            nearest = distance;
        }
    }

    $('interaction').textContent = nearbyStation
        ? `[ E ] ${nearbyStation.title}`
        : '';
}

/* FARE KONTROLÜ */

document.addEventListener('mousemove', event => {
    if (state !== 'playing') return;

    if (
        document.pointerLockElement !== renderer.domElement &&
        event.buttons !== 1
    ) return;

    yaw -= event.movementX * 0.002;

    pitch -= event.movementY * 0.002;

    pitch = Math.max(
        -Math.PI / 2 + 0.1,
        Math.min(Math.PI / 2 - 0.1, pitch)
    );
});

renderer.domElement.addEventListener('click', () => {
    if (state === 'playing') {
        renderer.domElement.requestPointerLock?.();
    }
});

/* KLAVYE KONTROLÜ */

document.addEventListener('keydown', event => {
    if (state !== 'playing') return;

    keys[event.code] = true;

    if (event.repeat) return;

    if (event.code === 'KeyF') {
        flashlightMode = flashlightMode === 1 ? 0 : 1;
        updateFlashlight();
    }

    if (event.code === 'KeyQ') {
        flashlightMode = flashlightMode === 2 ? 1 : 2;
        updateFlashlight();
    }

    if (event.code === 'KeyE' && nearbyStation) {
        nearbyStation.action();
    }
});

document.addEventListener('keyup', event => {
    keys[event.code] = false;
});

window.addEventListener('blur', () => {
    Object.keys(keys).forEach(k => keys[k] = false);
});

/* DURAKLATMA */

document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement && state === 'playing') {
        state = 'puzzle';

        Object.keys(keys).forEach(k => keys[k] = false);

        openPuzzle(
            'OYUN DURAKLATILDI',
            'Devam etmek için aşağıdaki butona bas.'
        );
    }
});

/* OYUN BAŞLATMA */

function startGame() {
    $('start-screen').hidden = true;
    $('help-screen').hidden = true;
    $('end-screen').hidden = true;
    $('hud').hidden = false;

    camera.position.set(0, 1.7, 23);

    yaw = 0;
    pitch = 0;

    state = 'playing';

    updateMission();
    updateFlashlight();

    renderer.domElement.requestPointerLock?.();
}

/* OYUN BİTİŞİ */

function finishGame(won) {
    state = 'ended';

    document.exitPointerLock?.();

    $('hud').hidden = true;
    $('end-screen').hidden = false;

    $('end-title').textContent = won
        ? 'KURTULDUN!'
        : 'ZAMAN DOLDU';

    $('end-message').textContent = won
        ? 'Kampüsün sırrını çözdün ve gece yarısından önce kaçmayı başardın.'
        : 'Kampüsün kapıları kapandı. Bir sonraki denemende daha hızlı ol!';
}

/* BUTONLAR */

$('start-btn').onclick = startGame;

$('help-btn').onclick = () => {
    $('help-screen').hidden = false;
};

$('back-btn').onclick = () => {
    $('help-screen').hidden = true;
};

$('restart-btn').onclick = () => {
    window.location.reload();
};

/* GERİ SAYIM */

function updateTimer(dt) {
    remainingTime -= dt;

    if (remainingTime <= 0) {
        remainingTime = 0;
        finishGame(false);
    }

    const minutes = Math.floor(remainingTime / 60);
    const seconds = Math.floor(remainingTime % 60);

    $('timer').textContent =
        `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

    if (remainingTime < 60) {
        $('timer').style.color = '#ff526b';
    }
}

/* PENCERE BOYUTU */

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(window.innerWidth, window.innerHeight);
});

/* SİNEMATİK MENÜ ARKA PLANI */

$('start-screen').style.background =
    'radial-gradient(ellipse at center, rgba(5,8,15,.55), rgba(2,4,8,.93))';

camera.position.set(22, 13, 28);
camera.lookAt(0, 2, -5);

/* OYUN DÖNGÜSÜ */

function animate(now) {
    requestAnimationFrame(animate);

    const dt = Math.min((now - lastTime) / 1000, 0.05);

    lastTime = now;

    if (state === 'playing') {
        updatePlayer(dt);
        updateTimer(dt);
    }

    renderer.render(scene, camera);
}

requestAnimationFrame(animate);

/* CANLI MİNİ HARİTA */

const mapPanel = document.createElement('div');

mapPanel.style.cssText = `
    position: absolute;
    bottom: 25px;
    right: 25px;
    width: 240px;
    padding: 12px;
    background: rgba(5, 10, 20, .90);
    border: 1px solid #506784;
    border-radius: 6px;
    box-shadow: 0 0 25px rgba(0,0,0,.4);
`;

mapPanel.innerHTML = `
    <div style="
        display:flex;
        justify-content:space-between;
        color:#b9d8ff;
        letter-spacing:2px;
        font-size:13px;
        margin-bottom:10px;
    ">
        <span>KAMPÜS HARİTASI</span>
        <span>N ↑</span>
    </div>

    <canvas id="mini-map"
        width="432"
        height="380"
        style="width:100%;display:block;">
    </canvas>

    <div id="map-distance" style="
        font-size:14px;
        color:#c2a5ff;
        margin-top:8px;
        text-align:center;
    "></div>

    <div style="
        display:flex;
        justify-content:space-between;
        font-size:11px;
        margin-top:8px;
    ">
        <span style="color:#75dfff">● Sen</span>
        <span style="color:#c2a5ff">● Hedef</span>
    </div>
`;

$('hud').appendChild(mapPanel);

const mapCanvas = $('mini-map');
const mapCtx = mapCanvas.getContext('2d');

function mapX(x) {
    return 16 + ((x + 38) / 76) * 400;
}

function mapZ(z) {
    return 16 + ((z + 36) / 68) * 348;
}

function mapRect(x, z, w, d, color) {
    mapCtx.fillStyle = color;

    mapCtx.fillRect(
        mapX(x - w / 2),
        mapZ(z - d / 2),
        w / 76 * 400,
        d / 68 * 348
    );
}

function drawMapBuilding(name, x, z, active) {
    mapRect(
        x, z, 16, 12,
        active ? '#51436d' : '#263a50'
    );

    mapCtx.strokeStyle =
        active ? '#c2a5ff' : '#55708d';

    mapCtx.lineWidth = active ? 3 : 1.5;

    mapCtx.strokeRect(
        mapX(x - 8),
        mapZ(z - 6),
        16 / 76 * 400,
        12 / 68 * 348
    );

    mapCtx.fillStyle = '#e5edf8';
    mapCtx.font = 'bold 12px Arial';
    mapCtx.textAlign = 'center';

    mapCtx.fillText(name, mapX(x), mapZ(z) + 4);
}

function drawMiniMap() {
    mapCtx.clearRect(
        0, 0, mapCanvas.width, mapCanvas.height
    );

    mapCtx.fillStyle = '#101c2a';
    mapCtx.fillRect(0, 0, 432, 380);

    // Kampüs sınırları
    mapCtx.strokeStyle = '#607691';
    mapCtx.lineWidth = 2;
    mapCtx.strokeRect(16, 16, 400, 348);

    // Yürüyüş yolları
    mapRect(0, 0, 7, 60, '#3c4a5e');
    mapRect(0, 7, 58, 5, '#3c4a5e');

    // Yeşil alanlar
    mapRect(-26, 15, 14, 18, '#233c36');
    mapRect(26, 15, 14, 18, '#233c36');

    // Binalar
    drawMapBuilding(
        'KÜTÜPHANE', -17, -3, mission === 0
    );

    drawMapBuilding(
        'ELEKTRİK', 17, -3, mission === 1
    );

    drawMapBuilding(
        'GÜVENLİK', 0, -23, mission === 2
    );

    // Ana çıkış
    mapRect(
        0, 31, 13, 1.5,
        mission === 3 ? '#c2a5ff' : '#806c4b'
    );

    mapCtx.fillStyle = '#dceaff';
    mapCtx.font = 'bold 13px Arial';
    mapCtx.textAlign = 'center';

    mapCtx.fillText('ÇIKIŞ', mapX(0), mapZ(28));

    // Aktif görev hedefi
    const targets = [
        {
            x: -17,
            z: clueFound ? -0.5 : -7,
            name: 'Kütüphane'
        },
        {
            x: 17,
            z: -7,
            name: 'Elektrik odası'
        },
        {
            x: 0,
            z: -23.8,
            name: 'Güvenlik'
        },
        {
            x: 0,
            z: 29.5,
            name: 'Ana çıkış'
        }
    ];

    const target = targets[mission];

    if (target) {
        const tx = mapX(target.x);
        const tz = mapZ(target.z);

        mapCtx.beginPath();
        mapCtx.arc(tx, tz, 9, 0, Math.PI * 2);

        mapCtx.strokeStyle = '#d2acff';
        mapCtx.lineWidth = 3;
        mapCtx.stroke();

        mapCtx.beginPath();
        mapCtx.arc(tx, tz, 4, 0, Math.PI * 2);

        mapCtx.fillStyle = '#d2acff';
        mapCtx.fill();

        const distance = Math.round(
            Math.hypot(
                camera.position.x - target.x,
                camera.position.z - target.z
            )
        );

        $('map-distance').textContent =
            target.name + ' · ' + distance + ' m';
    }

    // Oyuncunun konumu
    const px = mapX(camera.position.x);
    const pz = mapZ(camera.position.z);

    mapCtx.beginPath();
    mapCtx.arc(px, pz, 14, 0, Math.PI * 2);
    mapCtx.fillStyle = 'rgba(117,223,255,.18)';
    mapCtx.fill();

    // Oyuncunun baktığı yön
    mapCtx.save();
    mapCtx.translate(px, pz);
    mapCtx.rotate(-yaw);

    mapCtx.beginPath();
    mapCtx.moveTo(0, -12);
    mapCtx.lineTo(-7, 8);
    mapCtx.lineTo(0, 4);
    mapCtx.lineTo(7, 8);
    mapCtx.closePath();

    mapCtx.fillStyle = '#75dfff';
    mapCtx.shadowColor = '#75dfff';
    mapCtx.shadowBlur = 10;
    mapCtx.fill();

    mapCtx.restore();
}

// Haritayı saniyede 10 kez güncelle
setInterval(() => {
    if (state === 'playing') {
        drawMiniMap();
    }
}, 100);

/* MIDNIGHT 2.0 - GELİŞMİŞ KAMPÜS TASARIMI */

(() => {

    // Özgün taş duvar ve zemin dokuları
    function stoneTexture(colors, columns, rows) {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;

        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#34383e';
        ctx.fillRect(0, 0, 512, 512);

        const w = 512 / columns;
        const h = 512 / rows;

        for (let row = 0; row < rows; row++) {
            for (let col = -1; col <= columns; col++) {
                const x = col * w + (row % 2) * w / 2;
                const y = row * h;

                ctx.fillStyle = colors[
                    Math.floor(Math.random() * colors.length)
                ];

                ctx.fillRect(x + 2, y + 2, w - 4, h - 4);

                ctx.fillStyle = 'rgba(255,255,255,.08)';
                ctx.fillRect(x + 3, y + 3, w - 6, 2);
            }
        }

        for (let i = 0; i < 18000; i++) {
            ctx.fillStyle = Math.random() > .5
                ? 'rgba(255,255,255,.045)'
                : 'rgba(0,0,0,.07)';

            ctx.fillRect(
                Math.random() * 512,
                Math.random() * 512,
                2,
                2
            );
        }

        const texture = new THREE.CanvasTexture(canvas);

        texture.colorSpace = THREE.SRGBColorSpace;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.anisotropy = Math.min(
            8,
            renderer.capabilities.getMaxAnisotropy()
        );

        return texture;
    }

    // Duvar dokusu
    const masonry = stoneTexture(
        ['#777b80', '#868889', '#92908a', '#696e74'],
        5,
        8
    );

    masonry.repeat.set(3, 2);

    wallMaterial.map = masonry;
    wallMaterial.needsUpdate = true;

    // Yağmurla ıslanmış taş yollar
    const paving = stoneTexture(
        ['#535962', '#616873', '#484e57', '#707781'],
        6,
        8
    );

    function pavingArea(x, z, w, d, height) {
        const texture = paving.clone();

        texture.needsUpdate = true;
        texture.repeat.set(w / 4, d / 4);

        const material = new THREE.MeshStandardMaterial({
            map: texture,
            roughness: 0.48,
            metalness: 0.12
        });

        const mesh = new THREE.Mesh(
            new THREE.PlaneGeometry(w, d),
            material
        );

        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(x, height, z);
        mesh.receiveShadow = true;

        scene.add(mesh);
    }

    pavingArea(0, 0, 7, 60, 0.065);
    pavingArea(0, 7, 58, 5, 0.075);

    // Mimari malzemeler
    const stone = new THREE.MeshStandardMaterial({
        color: 0xa1a3a8,
        roughness: 0.8
    });

    const darkStone = new THREE.MeshStandardMaterial({
        color: 0x444b56,
        roughness: 0.75
    });

    const windowGlass = new THREE.MeshStandardMaterial({
        color: 0x30445a,
        metalness: 0.3,
        roughness: 0.25,
        emissive: 0x17283d,
        emissiveIntensity: 0.8
    });

    function detail(x, y, z, w, h, d, material) {
        const object = box(
            x, y, z, w, h, d, material
        );

        object.castShadow = false;

        return object;
    }

    // Detaylı pencere çerçevesi
    function detailedWindow(x, z) {
        detail(x, 2.3, z, 1.9, 2.2, .15, darkStone);
        detail(x, 2.3, z + .1, 1.65, 1.95, .08, windowGlass);

        // Dikey ve yatay bölmeler
        detail(x, 2.3, z + .16, .065, 1.95, .06, stone);
        detail(x, 2.3, z + .16, 1.65, .065, .06, stone);

        // Pencere altı mermer
        detail(x, 1.23, z + .15, 2.1, .16, .36, stone);
        detail(x, 3.4, z + .08, 2.1, .17, .30, stone);
    }

    // Bina cephelerini zenginleştir
    function upgradeBuilding(x, z) {
        const front = z + 6;

        // Çatı silmeleri
        detail(x, 4.92, front + .28, 16.6, .23, .45, stone);
        detail(x, 5.15, front + .32, 17, .15, .60, darkStone);

        // Bina tabanı
        detail(x - 5, .25, front + .2, 6, .5, .24, darkStone);
        detail(x + 5, .25, front + .2, 6, .5, .24, darkStone);

        // Giriş sütunları
        for (const dx of [-2.15, 2.15]) {
            detail(
                x + dx, 1.7, front + .35,
                .38, 3.4, .5, stone
            );

            detail(
                x + dx, .16, front + .35,
                .64, .32, .72, darkStone
            );

            detail(
                x + dx, 3.4, front + .35,
                .65, .24, .7, stone
            );
        }

        detail(x, 3.5, front + .4, 4.9, .28, .75, stone);

        // Giriş basamağı
        detail(x, .055, front + .6, 4.5, .11, 1.5, darkStone);

        // Pencereler
        for (const dx of [-6, -3.4, 3.4, 6]) {
            detailedWindow(x + dx, front + .38);
        }

        // Cephe köşeleri
        for (const dx of [-7.8, 7.8]) {
            detail(
                x + dx, 2.55, front + .25,
                .34, 5.1, .45, stone
            );
        }

        // Giriş lambaları
        const bulbMaterial = new THREE.MeshBasicMaterial({
            color: 0xffca89
        });

        for (const dx of [-2.4, 2.4]) {
            detail(
                x + dx, 2.9, front + .65,
                .23, .42, .24, metalMaterial
            );

            detail(
                x + dx, 2.9, front + .8,
                .14, .3, .08, bulbMaterial
            );
        }

        // İç mekân taş döşemesi
        pavingArea(x, z, 15.4, 11.4, .11);
    }

    upgradeBuilding(-17, -3);
    upgradeBuilding(17, -3);
    upgradeBuilding(0, -23);

    // Ağaçları zenginleştir
    const oldTrees = scene.children.filter(object =>
        object.geometry &&
        object.geometry.type === 'ConeGeometry'
    );

    const foliageMaterial = new THREE.MeshStandardMaterial({
        color: 0x243e32,
        roughness: 1
    });

    oldTrees.forEach(oldTree => {
        const x = oldTree.position.x;
        const z = oldTree.position.z;

        for (let i = 0; i < 2; i++) {
            const crown = new THREE.Mesh(
                new THREE.ConeGeometry(
                    1.65 - i * .45,
                    3.3,
                    12
                ),
                foliageMaterial
            );

            crown.position.set(
                x,
                4.5 + i * 1.15,
                z
            );

            scene.add(crown);
        }
    });

    // Dekoratif bitkiler
    const bushMaterial = new THREE.MeshStandardMaterial({
        color: 0x30483b,
        roughness: 1
    });

    for (const x of [-29, -24, 24, 29]) {
        for (const z of [9, 21]) {
            const bush = new THREE.Mesh(
                new THREE.IcosahedronGeometry(.85, 1),
                bushMaterial
            );

            bush.position.set(x, .65, z);

            scene.add(bush);
        }
    }

    // Kampüs yönlendirme tabelası
    detail(-3.9, 1.8, 10, .16, 3.6, .16, metalMaterial);
    detail(3.9, 1.8, 10, .16, 3.6, .16, metalMaterial);

    sign(
        '← KÜTÜPHANE  |  GÜVENLİK ↑  |  ELEKTRİK →',
        0, 3.1, 10,
        8.1, .65,
        '#e8efff'
    );

    // Kütüphane terminali
    detail(
        -17, 1.35, -2.2,
        1.1, .65, .15,
        metalMaterial
    );

    detail(
        -17, 1.35, -2.1,
        .92, .48, .07,
        monitorMaterial
    );

    detail(
        -17, 1.01, -1.8,
        .9, .06, .32,
        metalMaterial
    );

    // Güvenlik masasındaki ekranlar
    for (let i = -1; i <= 1; i++) {
        detail(
            i * 1.05, 1.18, -25,
            .12, .35, .18,
            metalMaterial
        );

        detail(
            i * 1.05, 1.01, -25,
            .52, .06, .30,
            metalMaterial
        );
    }

    // Elektrik odasında kablolar ve ekipmanlar
    for (let i = 0; i < 4; i++) {
        detail(
            13.8 + i * .25,
            2.5,
            -8.65,
            .08, 4, .12,
            metalMaterial
        );
    }

    detail(
        22, 1.5, -7,
        1.6, 3, 1,
        metalMaterial
    );

    // Atmosferik gece ışıkları
    scene.traverse(object => {
        if (object.isHemisphereLight) {
            object.color.set(0xafc4e8);
            object.groundColor.set(0x424943);
            object.intensity = 1;
        }
    });

    moonLight.color.set(0xa8bbde);
    moonLight.intensity = 1.25;

    lampLights.forEach(light => {
        light.color.set(0xffbf80);
    });

    // YAĞMUR EFEKTİ
    const rainCount = 650;
    const rainPositions = new Float32Array(rainCount * 6);

    function resetDrop(index) {
        const x = (Math.random() - .5) * 36;
        const y = 3 + Math.random() * 14;
        const z = (Math.random() - .5) * 36;

        rainPositions[index] = x;
        rainPositions[index + 1] = y;
        rainPositions[index + 2] = z;

        rainPositions[index + 3] = x + .04;
        rainPositions[index + 4] = y - .35;
        rainPositions[index + 5] = z + .02;
    }

    for (let i = 0; i < rainPositions.length; i += 6) {
        resetDrop(i);
    }

    const rainGeometry = new THREE.BufferGeometry();

    rainGeometry.setAttribute(
        'position',
        new THREE.BufferAttribute(rainPositions, 3)
    );

    const rainMaterial = new THREE.LineBasicMaterial({
        color: 0xb6c9e2,
        transparent: true,
        opacity: .28,
        depthWrite: false
    });

    const rain = new THREE.LineSegments(
        rainGeometry,
        rainMaterial
    );

    rain.frustumCulled = false;
    rain.visible = false;

    scene.add(rain);

    function isIndoors() {
        return [
            [-17, -3],
            [17, -3],
            [0, -23]
        ].some(([x, z]) =>
            Math.abs(camera.position.x - x) < 7.8 &&
            Math.abs(camera.position.z - z) < 5.8
        );
    }

    setInterval(() => {
        rain.visible =
            state === 'playing' && !isIndoors();

        if (!rain.visible) return;

        rain.position.x = camera.position.x;
        rain.position.z = camera.position.z;

        for (let i = 0; i < rainPositions.length; i += 6) {
            rainPositions[i + 1] -= .4;
            rainPositions[i + 4] -= .4;

            if (rainPositions[i + 1] < .1) {
                resetDrop(i);
            }
        }

        rainGeometry.attributes.position.needsUpdate = true;

    }, 40);

})();

/* MIDNIGHT - ÖZGÜN SES SİSTEMİ */

(() => {

    let context = null;
    let master = null;
    let rainGain = null;
    let noiseBuffer = null;
    let muted = false;

    let previousMission = mission;
    let previousState = state;
    let previousX = 0;
    let previousZ = 0;
    let stepDistance = 0;
    let heartbeatTime = 0;

    // Ses durumu göstergesi
    const soundStatus = document.createElement('div');

    soundStatus.style.cssText = `
        position:absolute;
        bottom:82px;
        left:30px;
        padding:8px 15px;
        color:#c3d6f0;
        background:rgba(5,10,20,.75);
        font-size:14px;
        letter-spacing:1px;
    `;

    soundStatus.textContent = 'SES: Açık [M]';

    $('hud').appendChild(soundStatus);

    const helpSound = document.createElement('p');
    helpSound.textContent = 'M — Sesi aç / kapat';

    $('help-screen').insertBefore(
        helpSound,
        $('back-btn')
    );

    // Yapay ses dalgası oluştur
    function createNoise() {
        const length = context.sampleRate * 3;

        const buffer = context.createBuffer(
            1,
            length,
            context.sampleRate
        );

        const data = buffer.getChannelData(0);

        for (let i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        return buffer;
    }

    // Ses motoru
    function startSound() {
        if (context) {
            context.resume().catch(() => {});
            return;
        }

        const AudioEngine =
            window.AudioContext ||
            window.webkitAudioContext;

        if (!AudioEngine) {
            soundStatus.textContent = 'SES: Desteklenmiyor';
            return;
        }

        context = new AudioEngine();

        master = context.createGain();
        master.gain.value = .45;

        master.connect(context.destination);

        noiseBuffer = createNoise();

        const rain = context.createBufferSource();
        rain.buffer = noiseBuffer;
        rain.loop = true;

        const rainFilter = context.createBiquadFilter();

        rainFilter.type = 'bandpass';
        rainFilter.frequency.value = 1600;
        rainFilter.Q.value = .45;

        rainGain = context.createGain();
        rainGain.gain.value = 0;

        rain.connect(rainFilter);
        rainFilter.connect(rainGain);
        rainGain.connect(master);

        rain.start();

        previousX = camera.position.x;
        previousZ = camera.position.z;

        context.resume().catch(() => {});
    }

    $('start-btn').addEventListener('click', startSound);

    // Kısa elektronik sesler
    function tone(frequency, duration, volume, delay = 0) {
        if (!context || muted) return;

        const oscillator = context.createOscillator();
        const gain = context.createGain();

        const now = context.currentTime + delay;

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(
            frequency, now
        );

        gain.gain.setValueAtTime(.001, now);

        gain.gain.linearRampToValueAtTime(
            volume, now + .025
        );

        gain.gain.exponentialRampToValueAtTime(
            .001, now + duration
        );

        oscillator.connect(gain);
        gain.connect(master);

        oscillator.start(now);
        oscillator.stop(now + duration + .02);
    }

    // Ayak sesi
    function footstep() {
        if (!context || muted) return;

        const source = context.createBufferSource();

        source.buffer = noiseBuffer;

        const filter = context.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value =
            350 + Math.random() * 200;

        const volume = context.createGain();

        const now = context.currentTime;

        volume.gain.setValueAtTime(.19, now);

        volume.gain.exponentialRampToValueAtTime(
            .001, now + .13
        );

        source.connect(filter);
        filter.connect(volume);
        volume.connect(master);

        source.start(now, Math.random());
        source.stop(now + .15);
    }

    // Görev başarı sesi
    function missionSuccess() {
        tone(440, .24, .12);
        tone(554, .24, .12, .14);
        tone(659, .50, .14, .28);
    }

    // Kalp atışı
    function heartbeat() {
        tone(65, .16, .18);
        tone(55, .19, .15, .20);
    }

    // Kazanma sesi
    function victorySound() {
        tone(330, .40, .12);
        tone(440, .40, .12, .20);
        tone(554, .50, .14, .40);
        tone(660, .75, .17, .60);
    }

    // Zaman dolduğunda
    function defeatSound() {
        tone(220, .65, .14);
        tone(165, .80, .12, .35);
        tone(110, 1.10, .12, .70);
    }

    // Klavye sesleri
    document.addEventListener('keydown', event => {

        if (state !== 'playing' || event.repeat) return;

        if (event.code === 'KeyQ') {
            tone(620, .12, .10);
            tone(920, .20, .08, .09);
        }

        if (event.code === 'KeyF') {
            tone(180, .08, .10);
        }

        if (event.code === 'KeyM') {
            muted = !muted;

            soundStatus.textContent = muted
                ? 'SES: Kapalı [M]'
                : 'SES: Açık [M]';

            if (master && context) {
                master.gain.setTargetAtTime(
                    muted ? 0 : .45,
                    context.currentTime,
                    .04
                );
            }
        }
    });

    // İç mekân kontrolü
    function insideBuilding() {
        return [
            [-17, -3],
            [17, -3],
            [0, -23]
        ].some(([x, z]) =>
            Math.abs(camera.position.x - x) < 7.8 &&
            Math.abs(camera.position.z - z) < 5.8
        );
    }

    // Sesleri oyunla eşleştir
    setInterval(() => {

        if (!context || !rainGain) return;

        const playing = state === 'playing';

        const rainVolume = playing && !document.hidden
            ? (insideBuilding() ? .025 : .15)
            : 0;

        rainGain.gain.setTargetAtTime(
            rainVolume,
            context.currentTime,
            .2
        );

        // Oyuncunun adımları
        const distance = Math.hypot(
            camera.position.x - previousX,
            camera.position.z - previousZ
        );

        if (playing && distance < 3) {
            stepDistance += distance;

            if (stepDistance >= .85) {
                footstep();
                stepDistance = 0;
            }
        } else {
            stepDistance = 0;
        }

        previousX = camera.position.x;
        previousZ = camera.position.z;

        // Görev ilerlemesi
        if (mission > previousMission) {
            missionSuccess();
        }

        previousMission = mission;

        // Son dakika gerilimi
        if (playing && remainingTime <= 60) {
            if (
                context.currentTime - heartbeatTime > .85
            ) {
                heartbeat();
                heartbeatTime = context.currentTime;
            }
        }

        // Oyun bitişi
        if (
            state === 'ended' &&
            previousState !== 'ended'
        ) {
            if (mission === 3 && remainingTime > 0) {
                victorySound();
            } else {
                defeatSound();
            }
        }

        previousState = state;

    }, 100);

})();

/* MIDNIGHT - SİNEMATİK GÖREV EKRANLARI */

(() => {

    // Hikâyeyi geri sayımla uyumlu hale getir
    document.querySelector('.story').textContent =
        'Saat 23.50. Kampüste yalnızsın. Elektrikler kesildi ve çıkış kapıları kilitlendi. Gizli ipuçlarını bul, şifreleri çöz ve gece yarısından önce kampüsten kaç.';

    // Görev görsellerini önceden yükle
    [
        'kutuphane.png',
        'elektrik.png',
        'guvenlik.png',
        'final.png'
    ].forEach(file => {
        const image = new Image();
        image.src = file;
    });

    const puzzleTitle = $('puzzle-title');
    const puzzleCard = puzzle.firstElementChild;

    puzzleCard.style.width = 'min(560px, 100%)';
    puzzleCard.style.maxHeight = '94vh';
    puzzleCard.style.overflowY = 'auto';
    puzzleCard.style.padding = '22px';

    puzzleCard.classList.add('cinematic-puzzle');

    // Görev penceresindeki görsel
    const missionImage = document.createElement('img');

    missionImage.alt = 'MIDNIGHT görev görseli';
    missionImage.hidden = true;

    missionImage.style.cssText = `
        width:100%;
        height:clamp(100px, 20vh, 180px);
        object-fit:cover;
        border:1px solid #506784;
        border-radius:4px;
        margin-bottom:15px;
    `;

    puzzleCard.insertBefore(
        missionImage,
        puzzleTitle
    );

    function updateMissionImage() {

        const title = puzzleTitle.textContent.trim();

        let file = '';

        if ([
            'GİZLİ MESAJ',
            'ŞİFRE BULUNDU',
            'TERMİNAL',
            'TERMİNAL KİLİTLİ',
            'ŞİFRELİ TERMİNAL',
            'ERİŞİM ONAYLANDI'
        ].includes(title)) {

            file = 'kutuphane.png';

        } else if ([
            'PANEL KİLİTLİ',
            'GÜÇ AKTİF',
            'GÜÇ SİSTEMİ',
            'ELEKTRİK AKTİF'
        ].includes(title)) {

            file = 'elektrik.png';

        } else if ([
            'GÜVENLİK SİSTEMİ KAPALI',
            'ERİŞİM KARTI ALINDI',
            'KART ALINDI'
        ].includes(title)) {

            file = 'guvenlik.png';

        } else if (title === 'ÇIKIŞ KİLİTLİ') {

            file = 'kapak.png';
        }

        if (!file) {
            missionImage.hidden = true;
            return;
        }

        missionImage.hidden = true;

        missionImage.onload = () => {
            missionImage.hidden = false;
        };

        missionImage.onerror = () => {
            missionImage.hidden = true;
        };

        if (missionImage.getAttribute('src') !== file) {
            missionImage.src = file;
        }

        if (
            missionImage.complete &&
            missionImage.naturalWidth > 0
        ) {
            missionImage.hidden = false;
        }
    }

    const missionObserver = new MutationObserver(
        updateMissionImage
    );

    missionObserver.observe(puzzleTitle, {
        childList: true,
        characterData: true,
        subtree: true
    });

    // Görev pencerelerinin tasarımı
    const cinematicStyle = document.createElement('style');

    cinematicStyle.textContent = `
        .cinematic-puzzle h2 {
            font-size:23px;
            margin-top:0;
            letter-spacing:3px;
            color:#c6d9f5;
        }

        .cinematic-puzzle #puzzle-content {
            margin:15px 0 !important;
        }

        #puzzle-controls {
            display:flex;
            flex-wrap:wrap;
            align-items:center;
            justify-content:center;
            gap:8px;
        }

        #puzzle-controls button {
            flex:1;
            min-width:100px;
            width:auto;
            padding:12px 10px;
            margin:5px 0;
            letter-spacing:2px;
        }

        #puzzle-close {
            margin:10px auto 0;
        }

        #result-stats {
            display:flex;
            flex-wrap:wrap;
            justify-content:center;
            gap:15px;
            margin:0 0 20px;
        }

        .result-stat {
            min-width:125px;
            padding:15px;
            background:rgba(5,10,20,.8);
            border:1px solid #617b9d;
        }

        .result-stat span {
            display:block;
            color:#abbfd8;
            font-size:13px;
            letter-spacing:2px;
        }

        .result-stat strong {
            display:block;
            font-size:30px;
            color:#eaf2ff;
            margin-top:5px;
        }
    `;

    document.head.appendChild(cinematicStyle);

    // Final ekranı
    const resultScreen = $('end-screen');
    const resultTitle = $('end-title');

    const statistics = document.createElement('div');
    statistics.id = 'result-stats';

    resultScreen.insertBefore(
        statistics,
        $('restart-btn')
    );

    function updateResultScreen() {

        const title = resultTitle.textContent.trim();

        if (!title) return;

        const won = title === 'KURTULDUN!';

        const seconds = Math.max(
            0,
            Math.floor(remainingTime)
        );

        const minutes = Math.floor(seconds / 60);
        const remainder = seconds % 60;

        const timeText =
            String(minutes).padStart(2, '0') +
            ':' +
            String(remainder).padStart(2, '0');

        // Her görev 100 puan, başarılı kaçışta süre bonusu
        const score =
            mission * 100 + (won ? seconds : 0);

        statistics.innerHTML = `
            <div class="result-stat">
                <span>GÖREVLER</span>
                <strong>${mission}/3</strong>
            </div>

            <div class="result-stat">
                <span>KALAN SÜRE</span>
                <strong>${timeText}</strong>
            </div>

            <div class="result-stat">
                <span>PUAN</span>
                <strong>${score}</strong>
            </div>
        `;

        if (won) {

            resultScreen.style.background =
                'linear-gradient(rgba(3,7,15,.35), rgba(3,7,15,.75)), url("final.png") center / cover no-repeat';

            resultTitle.style.color = '#d4eaff';

        } else {

            resultScreen.style.background =
                'linear-gradient(rgba(15,3,8,.65), rgba(3,6,12,.90)), url("kapak.png") center / cover no-repeat';

            resultTitle.style.color = '#ff8e9c';
        }
    }

    const resultObserver = new MutationObserver(
        updateResultScreen
    );

    resultObserver.observe(resultTitle, {
        childList: true,
        characterData: true,
        subtree: true
    });

})();

/* MIDNIGHT - GECE NÖBETÇİSİ VE KOVALAMACA */

(() => {

    // Nöbetçi karakteri
    const guard = new THREE.Group();

    const cloakMaterial = new THREE.MeshStandardMaterial({
        color: 0x141923,
        roughness: 1
    });

    const hoodMaterial = new THREE.MeshStandardMaterial({
        color: 0x070a11,
        roughness: 1
    });

    const eyeMaterial = new THREE.MeshBasicMaterial({
        color: 0xff6655
    });

    function guardPart(geometry, material, x, y, z) {
        const mesh = new THREE.Mesh(geometry, material);

        mesh.position.set(x, y, z);
        mesh.castShadow = true;

        guard.add(mesh);

        return mesh;
    }

    // Uzun siyah pelerin
    guardPart(
        new THREE.CylinderGeometry(.35, .65, 1.65, 10),
        cloakMaterial,
        0, 1.05, 0
    );

    // Kapüşon
    guardPart(
        new THREE.SphereGeometry(.35, 16, 16),
        hoodMaterial,
        0, 2.05, 0
    );

    // Parlayan gözler
    for (const x of [-.11, .11]) {
        guardPart(
            new THREE.SphereGeometry(.045, 8, 8),
            eyeMaterial,
            x, 2.06, .32
        );
    }

    // Kollar
    for (const x of [-.43, .43]) {
        guardPart(
            new THREE.CylinderGeometry(.12, .1, .85, 8),
            cloakMaterial,
            x, 1.22, 0
        );
    }

    guard.position.set(0, 0, -12);
    guard.rotation.y = Math.PI / 2;

    scene.add(guard);

    // Devriye güzergâhı
    const patrolPoints = [
        [0, -12],
        [27, -12],
        [27, 7],
        [8, 7],
        [0, 15],
        [-8, 7],
        [-27, 7],
        [-27, -12]
    ];

    let patrolIndex = 1;
    let guardMode = 'patrol';
    let detection = 0;
    let lostTime = 0;
    let lastSeen = null;
    let immunity = 0;

    let facingX = 1;
    let facingZ = 0;

    let guardRoute = [];
    let routeCooldown = 0;

    // Nöbetçi göstergesi
    const guardStatus = document.createElement('div');

    guardStatus.style.cssText = `
        position:absolute;
        top:80px;
        left:50%;
        transform:translateX(-50%);
        width:220px;
        padding:9px 12px;
        background:rgba(5,10,20,.88);
        border:1px solid #506784;
        text-align:center;
        font-size:13px;
        letter-spacing:1px;
    `;

    guardStatus.innerHTML = `
        <div id="guard-label"
            style="color:#84e6be;">
            GİZLİ
        </div>

        <div style="
            height:5px;
            background:#303a48;
            margin-top:7px;
        ">
            <div id="guard-detection" style="
                height:100%;
                width:0%;
                background:#ff526b;
                transition:width .15s;
            "></div>
        </div>

        <div id="guard-hint" style="
            font-size:11px;
            margin-top:6px;
            color:#b6c5da;
        ">
            Nöbetçiden uzak dur.
        </div>
    `;

    $('hud').appendChild(guardStatus);

    // Kovalamaca sırasında kırmızı ekran kenarları
    const dangerEffect = document.createElement('div');

    dangerEffect.style.cssText = `
        position:fixed;
        inset:0;
        pointer-events:none;
        box-shadow:inset 0 0 130px rgba(220,25,50,.65);
        opacity:0;
        transition:opacity .4s;
    `;

    $('hud').prepend(dangerEffect);

    // Yakalanma bildirimi
    const catchNotice = document.createElement('div');

    catchNotice.style.cssText = `
        position:absolute;
        bottom:190px;
        left:50%;
        transform:translateX(-50%);
        background:rgba(100,10,22,.9);
        color:#fff;
        padding:15px 25px;
        font-size:18px;
        display:none;
        text-align:center;
    `;

    $('hud').appendChild(catchNotice);

    // İç mekânlar güvenli bölgedir
    function roomAt(x, z, margin = 0) {
        return [
            [-17, -3],
            [17, -3],
            [0, -23]
        ].some(([bx, bz]) =>
            Math.abs(x - bx) < 8 + margin &&
            Math.abs(z - bz) < 6 + margin
        );
    }

    function guardCanMove(x, z) {
        return canMove(x, z) && !roomAt(x, z, .4);
    }

    // Görüş ve duvar kontrolü
    function clearLine(ax, az, bx, bz, test) {
        const distance = Math.hypot(bx - ax, bz - az);

        const steps = Math.max(
            1,
            Math.ceil(distance / .5)
        );

        for (let i = 1; i <= steps; i++) {
            const x = ax + (bx - ax) * i / steps;
            const z = az + (bz - az) * i / steps;

            if (!test(x, z)) return false;
        }

        return true;
    }

    // Nöbetçinin engellere takılmaması için yol ağı
    const nodes = [];
    const grid = new Map();

    for (let i = 0; i < 36; i++) {
        for (let j = 0; j < 32; j++) {

            const x = -35 + i * 2;
            const z = -33 + j * 2;

            if (guardCanMove(x, z)) {

                const node = {
                    i, j, x, z,
                    links: []
                };

                nodes.push(node);

                grid.set(`${i},${j}`, node);
            }
        }
    }

    for (const node of nodes) {
        for (const [di, dj] of [
            [1, 0], [-1, 0], [0, 1], [0, -1]
        ]) {
            const next = grid.get(
                `${node.i + di},${node.j + dj}`
            );

            if (
                next &&
                clearLine(
                    node.x, node.z,
                    next.x, next.z,
                    guardCanMove
                )
            ) {
                node.links.push(next);
            }
        }
    }

    function nearestNode(x, z, reachable = false) {
        let best = null;
        let distance = Infinity;

        for (const node of nodes) {

            const d = Math.hypot(
                node.x - x,
                node.z - z
            );

            if (d >= distance) continue;

            if (
                reachable &&
                !clearLine(
                    x, z,
                    node.x, node.z,
                    guardCanMove
                )
            ) continue;

            best = node;
            distance = d;
        }

        return best;
    }

    function findGuardRoute(x, z) {

        const start = nearestNode(
            guard.position.x,
            guard.position.z,
            true
        );

        const goal = nearestNode(x, z, false);

        if (!start || !goal) return [];

        const queue = [start];
        const parents = new Map([[start, null]]);

        for (let i = 0; i < queue.length; i++) {

            const current = queue[i];

            if (current === goal) break;

            for (const next of current.links) {
                if (parents.has(next)) continue;

                parents.set(next, current);
                queue.push(next);
            }
        }

        if (!parents.has(goal)) return [];

        const route = [];
        let current = goal;

        while (current) {
            route.unshift(current);
            current = parents.get(current);
        }

        if (
            route.length > 1 &&
            clearLine(
                guard.position.x,
                guard.position.z,
                route[1].x,
                route[1].z,
                guardCanMove
            )
        ) {
            route.shift();
        }

        return route;
    }

    // Nöbetçiyi hedefe doğru hareket ettir
    function moveGuard(targetX, targetZ, speed, dt) {

        let x = targetX;
        let z = targetZ;

        routeCooldown -= dt;

        if (!clearLine(
            guard.position.x,
            guard.position.z,
            x, z,
            guardCanMove
        )) {

            if (routeCooldown <= 0) {
                guardRoute = findGuardRoute(
                    targetX, targetZ
                );

                routeCooldown = .45;
            }

            while (
                guardRoute.length &&
                Math.hypot(
                    guardRoute[0].x -
                        guard.position.x,
                    guardRoute[0].z -
                        guard.position.z
                ) < .35
            ) {
                guardRoute.shift();
            }

            if (!guardRoute.length) return;

            x = guardRoute[0].x;
            z = guardRoute[0].z;

        } else {
            guardRoute = [];
        }

        const dx = x - guard.position.x;
        const dz = z - guard.position.z;
        const distance = Math.hypot(dx, dz);

        if (distance < .05) return;

        facingX = dx / distance;
        facingZ = dz / distance;

        guard.rotation.y = Math.atan2(
            facingX,
            facingZ
        );

        const step = Math.min(
            speed * dt,
            distance
        );

        const nx =
            guard.position.x + facingX * step;

        const nz =
            guard.position.z + facingZ * step;

        if (guardCanMove(nx, nz)) {
            guard.position.x = nx;
            guard.position.z = nz;
        }

        // Yürüyüş animasyonu
        guard.position.y =
            Math.sin(performance.now() * .008) * .025;
    }

    // Devriyeye geri dön
    function returnToPatrol() {

        guardMode = 'patrol';
        detection = 0;
        lostTime = 0;
        guardRoute = [];
        routeCooldown = 0;

        let closest = Infinity;

        patrolPoints.forEach(([x, z], index) => {

            const distance = Math.hypot(
                x - guard.position.x,
                z - guard.position.z
            );

            if (distance < closest) {
                closest = distance;
                patrolIndex = index;
            }
        });
    }

    // Yakalanma ve zaman cezası
    function caughtPlayer() {

        remainingTime = Math.max(
            0,
            remainingTime - 45
        );

        catchNotice.textContent =
            'YAKALANDIN! 45 saniye kaybettin.';

        catchNotice.style.display = 'block';

        setTimeout(() => {
            catchNotice.style.display = 'none';
        }, 3500);

        camera.position.set(0, 1.7, 23);

        yaw = 0;
        pitch = 0;

        Object.keys(keys).forEach(key => {
            keys[key] = false;
        });

        guard.position.set(0, 0, -12);

        guardMode = 'patrol';
        patrolIndex = 1;
        detection = 0;
        lostTime = 0;
        guardRoute = [];
        routeCooldown = 0;

        immunity = 5;
    }

    // Nöbetçi davranışları
    let previousTick = performance.now();

    setInterval(() => {

        const now = performance.now();

        const dt = Math.min(
            (now - previousTick) / 1000,
            .08
        );

        previousTick = now;

        if (state !== 'playing') return;

        immunity = Math.max(0, immunity - dt);

        const px = camera.position.x;
        const pz = camera.position.z;

        const dx = px - guard.position.x;
        const dz = pz - guard.position.z;

        const distance = Math.hypot(dx, dz);

        const safe = roomAt(px, pz, -.2);

        const running =
            (keys.ShiftLeft || keys.ShiftRight) &&
            (keys.KeyW || keys.KeyA ||
             keys.KeyS || keys.KeyD);

        // El feneri kapalıyken görünürlük azalır
        const sightRange =
            flashlightMode === 0 ? 9 : 17;

        const dot = (
            facingX * dx + facingZ * dz
        ) / Math.max(distance, .01);

        const clearSight =
            !safe &&
            immunity <= 0 &&
            distance < 23 &&
            clearLine(
                guard.position.x,
                guard.position.z,
                px, pz,
                canMove
            );

        const detected =
            clearSight &&
            (
                (distance < sightRange && dot > .55) ||
                (running && distance < 5) ||
                distance < 2.2
            );

        if (guardMode === 'patrol') {

            if (detected) {
                detection = Math.min(
                    1,
                    detection + dt * .8
                );
            } else {
                detection = Math.max(
                    0,
                    detection - dt * .55
                );
            }

            if (detection >= 1) {

                guardMode = 'chase';

                lastSeen = { x: px, z: pz };
                lostTime = 0;
                guardRoute = [];
                routeCooldown = 0;

            } else {

                const [tx, tz] =
                    patrolPoints[patrolIndex];

                moveGuard(tx, tz, 2.1, dt);

                if (
                    Math.hypot(
                        tx - guard.position.x,
                        tz - guard.position.z
                    ) < .5
                ) {
                    patrolIndex =
                        (patrolIndex + 1) %
                        patrolPoints.length;

                    routeCooldown = 0;
                }
            }

        } else {

            if (clearSight) {
                lastSeen = { x: px, z: pz };
                lostTime = 0;
            } else {
                lostTime += dt;
            }

            if (lastSeen) {
                moveGuard(
                    lastSeen.x,
                    lastSeen.z,
                    4.1,
                    dt
                );
            }

            if (lostTime > 3.5) {
                returnToPatrol();
            }

            if (
                !safe &&
                immunity <= 0 &&
                clearSight &&
                Math.hypot(
                    px - guard.position.x,
                    pz - guard.position.z
                ) < 1.2
            ) {
                caughtPlayer();
            }
        }

        // Görsel durum bildirimi
        const label = $('guard-label');
        const bar = $('guard-detection');
        const hint = $('guard-hint');

        bar.style.width =
            `${detection * 100}%`;

        if (guardMode === 'chase') {

            label.textContent = 'KOVALANIYORSUN!';
            label.style.color = '#ff526b';

            hint.textContent =
                'R ile koş veya binaya sığın!';

            dangerEffect.style.opacity = '1';

        } else if (detection > .05) {

            label.textContent = 'FARK EDİLİYORSUN!';
            label.style.color = '#ffcd6b';

            hint.textContent =
                'Işığı kapat ve uzaklaş.';

            dangerEffect.style.opacity = '.35';

        } else {

            label.textContent = safe
                ? 'GÜVENLİ BÖLGE'
                : 'GİZLİ';

            label.style.color = '#84e6be';

            hint.textContent = safe
                ? 'Nöbetçi içeri giremez.'
                : 'Nöbetçiden uzak dur.';

            dangerEffect.style.opacity = '0';
        }

    }, 50);

    // Mini haritada nöbetçiyi göster
    const originalDrawMap = drawMiniMap;

    drawMiniMap = function () {

        originalDrawMap();

        mapCtx.save();

        mapCtx.beginPath();

        mapCtx.arc(
            mapX(guard.position.x),
            mapZ(guard.position.z),
            6,
            0,
            Math.PI * 2
        );

        mapCtx.fillStyle = '#ff526b';
        mapCtx.shadowColor = '#ff526b';
        mapCtx.shadowBlur = 12;

        mapCtx.fill();

        mapCtx.restore();
    };

    const guardLegend = document.createElement('span');

    guardLegend.textContent = '● Nöbetçi';
    guardLegend.style.color = '#ff526b';

    mapPanel.lastElementChild.appendChild(guardLegend);

})();
// Koşma kontrolü ve hareket göstergesi
(() => {
 let sprintEnabled = false;

function syncShift(event) {
    if (
        event.type === "keydown" &&
        event.code === "KeyR" &&
        !event.repeat &&
        state === "playing"
    ) {
        sprintEnabled = !sprintEnabled;
    }

    keys.ShiftLeft = sprintEnabled && state === "playing";
    keys.ShiftRight = false;
}

    document.addEventListener("keydown", syncShift);
    document.addEventListener("keyup", syncShift);

    const indicator = document.createElement("div");

    indicator.style.cssText = `
        position: fixed;
        bottom: 140px;
        left: 38px;
        padding: 10px 18px;
        background: rgba(5, 13, 25, 0.85);
        color: #bcd5ff;
        font-size: 15px;
        letter-spacing: 2px;
        pointer-events: none;
    `;

    document.getElementById("hud").appendChild(indicator);

    setInterval(() => {
        const moving = keys.KeyW || keys.KeyA ||
                       keys.KeyS || keys.KeyD ||
                       keys.ArrowUp || keys.ArrowDown;

        const running = moving &&
            (keys.ShiftLeft || keys.ShiftRight);

        indicator.textContent = running
            ? "KOŞUYORSUN"
            : moving ? "YÜRÜYORSUN" : "HAREKET: BEKLİYOR";

        indicator.style.color = running
            ? "#ffd166" : "#bcd5ff";
    }, 80);
})();