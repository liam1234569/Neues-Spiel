let scene, camera, renderer, player, fence;
let zombies = [], bullets = [], keys = {};
let gameActive = false, deviceType = '', currentMode = '', score = 0, hp = 100;
let spawnInterval;

// Maus-Bewegung für PC
let pitch = 0, yaw = 0;

function setDevice(type) {
    deviceType = type;
    document.getElementById('step-1').classList.add('hidden');
    document.getElementById('step-2').classList.remove('hidden');
}

function startLevel(mode) {
    currentMode = mode;
    document.getElementById('main-menu').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    
    if(deviceType === 'mobile') {
        document.getElementById('mobile-controls').classList.remove('hidden');
    } else {
        // Maus im Fenster "einsperren" für Shooter-Steuerung (Pointer Lock)
        document.body.requestPointerLock = document.body.requestPointerLock || document.body.mozRequestPointerLock;
        document.body.requestPointerLock();
    }
    
    initGame();
}

function initGame() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a1a); // Dunkler Himmel
    scene.fog = new THREE.Fog(0x1a1a1a, 10, 60);

    camera = new THREE.PerspectiveCamera(75, window.innerWidth/window.innerHeight, 0.1, 1000);
    
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    document.body.appendChild(renderer.domElement);

    // Beleuchtung (wie Straßenlaternen)
    const ambient = new THREE.AmbientLight(0x222222);
    scene.add(ambient);
    const spotLight = new THREE.SpotLight(0xffddaa, 1.5);
    spotLight.position.set(0, 20, 10);
    spotLight.castShadow = true;
    scene.add(spotLight);

    buildEnvironment();

    // Spieler (GTA 3 Style Block-Charakter)
    const pGeo = new THREE.BoxGeometry(1, 2, 1);
    const pMat = new THREE.MeshStandardMaterial({color: 0x3366ff});
    player = new THREE.Mesh(pGeo, pMat);
    player.position.set(0, 1, 5);
    player.castShadow = true;
    scene.add(player);

    gameActive = true;

    // Event Listener
    window.addEventListener('keydown', e => keys[e.code] = true);
    window.addEventListener('keyup', e => keys[e.code] = false);
    
    if(deviceType === 'pc') {
        window.addEventListener('mousemove', (e) => {
            if (document.pointerLockElement === document.body) {
                yaw -= e.movementX * 0.002;
                pitch -= e.movementY * 0.002;
                pitch = Math.max(-Math.PI/3, Math.min(Math.PI/3, pitch)); // Kamera-Begrenzung
            }
        });
        window.addEventListener('mousedown', () => { if(gameActive) shoot(); });
    } else {
        document.getElementById('btn-shoot').addEventListener('touchstart', (e) => { e.preventDefault(); shoot(); });
    }

    if(currentMode === 'zombies') {
        spawnInterval = setInterval(spawnZombie, 1200);
    }
    
    animate();
}

function buildEnvironment() {
    // Asphalt Boden
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(100, 100), 
        new THREE.MeshStandardMaterial({color: 0x222222})
    );
    floor.rotation.x = -Math.PI/2;
    floor.receiveShadow = true;
    scene.add(floor);

    if(currentMode === 'zombies') {
        // Mauern der Gasse
        const wallMat = new THREE.MeshStandardMaterial({color: 0x443333});
        const leftWall = new THREE.Mesh(new THREE.BoxGeometry(2, 10, 80), wallMat);
        leftWall.position.set(-10, 5, -20);
        scene.add(leftWall);
        
        const rightWall = new THREE.Mesh(new THREE.BoxGeometry(2, 10, 80), wallMat);
        rightWall.position.set(10, 5, -20);
        scene.add(rightWall);

        // Zaun (Deckung)
        const fenceGeo = new THREE.BoxGeometry(18, 1.5, 0.5);
        const fenceMat = new THREE.MeshStandardMaterial({color: 0x555555, wireframe: true});
        fence = new THREE.Mesh(fenceGeo, fenceMat);
        fence.position.set(0, 0.75, 0);
        scene.add(fence);
    }
}

function spawnZombie() {
    if(!gameActive) return;
    const z = new THREE.Mesh(
        new THREE.BoxGeometry(1, 2, 1), 
        new THREE.MeshStandardMaterial({color: 0x33aa33}) // Grüne Zombies
    );
    z.position.set((Math.random() - 0.5) * 16, 1, -40);
    z.castShadow = true;
    scene.add(z);
    zombies.push(z);
}

function shoot() {
    if(!gameActive) return;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.15), new THREE.MeshBasicMaterial({color: 0xffdd00}));
    
    // Kugel startet beim Spieler und fliegt in Blickrichtung der Kamera
    b.position.copy(player.position);
    b.position.y += 0.5; // Auf Brusthöhe
    
    const direction = new THREE.Vector3(0, 0, -1);
    direction.applyEuler(new THREE.Euler(pitch, yaw, 0));
    b.userData.velocity = direction.multiplyScalar(1.5); // Geschwindigkeit
    
    scene.add(b);
    bullets.push(b);
}

function animate() {
    if(!gameActive) return;
    requestAnimationFrame(animate);

    // Spieler Bewegung (relativ zur Blickrichtung)
    const moveSpeed = 0.15;
    const direction = new THREE.Vector3();
    
    if(keys['KeyW']) direction.z -= moveSpeed;
    if(keys['KeyS']) direction.z += moveSpeed;
    if(keys['KeyA']) direction.x -= moveSpeed;
    if(keys['KeyD']) direction.x += moveSpeed;

    direction.applyEuler(new THREE.Euler(0, yaw, 0));
    player.position.add(direction);

    // Kollision mit Zaun verhindern
    if(currentMode === 'zombies' && player.position.z < 1) {
        player.position.z = 1;
    }

    // Kamera folgt dem Spieler (Fortnite/GTA Style über der Schulter)
    const cameraOffset = new THREE.Vector3(2, 3, 6); // Rechts, Oben, Hinten
    cameraOffset.applyEuler(new THREE.Euler(pitch, yaw, 0));
    camera.position.copy(player.position).add(cameraOffset);
    camera.lookAt(player.position.x, player.position.y + 1, player.position.z); // Guckt auf den Spieler

    // Kugeln bewegen
    for (let i = bullets.length - 1; i >= 0; i--) {
        let b = bullets[i];
        b.position.add(b.userData.velocity);
        
        if (b.position.distanceTo(player.position) > 80) {
            scene.remove(b); bullets.splice(i, 1); continue;
        }

        // Treffer checken
        for (let zi = zombies.length - 1; zi >= 0; zi--) {
            let z = zombies[zi];
            if(b.position.distanceTo(z.position) < 1.2) {
                scene.remove(z); zombies.splice(zi, 1);
                scene.remove(b); bullets.splice(i, 1);
                score += 15;
                document.getElementById('score-val').innerText = score;
                break; 
            }
        }
    }

    // Zombies bewegen
    for (let i = zombies.length - 1; i >= 0; i--) {
        let z = zombies[i];
        z.position.z += 0.08;
        
        // Zaun angreifen
        if(z.position.z > -0.5) {
            scene.remove(z); zombies.splice(i, 1);
            hp -= 10;
            document.getElementById('hp-fill').style.width = Math.max(0, hp) + "%";
            
            if(hp <= 0) {
                gameActive = false;
                document.exitPointerLock();
                alert("Der Zaun ist gefallen! Score: " + score);
                location.reload();
            }
        }
    }

    renderer.render(scene, camera);
}