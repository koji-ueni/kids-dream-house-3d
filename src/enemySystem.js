import * as THREE from 'three';

function createMonsterMesh(variant = 0) {
  const g = new THREE.Group();
  const colors = ['#7c3aed', '#16a34a', '#dc2626'];
  const bodyMat = new THREE.MeshStandardMaterial({ color: colors[variant % colors.length], roughness: 0.55 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#facc15', emissiveIntensity: 0.9 });
  const hornMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.95, 0.85), bodyMat);
  body.position.y = 0.65;
  body.castShadow = true;
  g.add(body);

  // Eyes facing +Z
  const e1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.08), eyeMat);
  e1.position.set(-0.2, 0.78, 0.43);
  g.add(e1);
  const e2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.08), eyeMat);
  e2.position.set(0.2, 0.78, 0.43);
  g.add(e2);

  // Horns
  const h1 = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 6), hornMat);
  h1.position.set(-0.28, 1.25, 0);
  h1.rotation.z = 0.25;
  g.add(h1);
  const h2 = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 6), hornMat);
  h2.position.set(0.28, 1.25, 0);
  h2.rotation.z = -0.25;
  g.add(h2);

  return g;
}

export class EnemySystem {
  constructor(scene, onStatsChange) {
    this.scene = scene;
    this.onStatsChange = onStatsChange;
    this.active = false;
    this.enemies = [];
    this.projectiles = [];
    this.hp = 100;
    this.maxHp = 100;
    this.score = 0;
    this.spawnTimer = 0;
    this.damageCooldown = 0;
    this.gameOver = false;

    this.projGeo = new THREE.SphereGeometry(0.18, 8, 8);
    this.projMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0ea5e9',
      emissiveIntensity: 1.5
    });
  }

  setActive(flag) {
    this.active = flag;
    if (flag) {
      this.reset();
    } else {
      this.clearAll();
      this.emitStats();
    }
  }

  reset() {
    this.clearAll();
    this.hp = this.maxHp;
    this.score = 0;
    this.spawnTimer = 0.5;
    this.damageCooldown = 0;
    this.gameOver = false;
    this.emitStats();
  }

  clearAll() {
    for (const e of this.enemies) this.scene.remove(e.mesh);
    for (const p of this.projectiles) this.scene.remove(p.mesh);
    this.enemies = [];
    this.projectiles = [];
  }

  emitStats() {
    if (this.onStatsChange) {
      this.onStatsChange({
        active: this.active,
        hp: this.hp,
        maxHp: this.maxHp,
        score: this.score,
        gameOver: this.gameOver
      });
    }
  }

  spawnEnemy(player) {
    if (this.enemies.length >= 8) return;
    const angle = Math.random() * Math.PI * 2;
    const dist = 14 + Math.random() * 8;
    const x = player.x + Math.cos(angle) * dist;
    const z = player.z + Math.sin(angle) * dist;
    const variant = Math.floor(Math.random() * 3);
    const mesh = createMonsterMesh(variant);
    mesh.position.set(x, 0, z);
    this.scene.add(mesh);
    this.enemies.push({
      mesh,
      x,
      z,
      y: 0,
      hp: 2,
      speed: 2.3 + Math.random() * 1.1,
      hop: Math.random() * Math.PI * 2
    });
  }

  fireProjectile(origin, dir) {
    if (!this.active || this.gameOver) return;
    const mesh = new THREE.Mesh(this.projGeo, this.projMat);
    mesh.position.copy(origin);
    this.scene.add(mesh);
    this.projectiles.push({
      mesh,
      vel: dir.clone().normalize().multiplyScalar(22),
      life: 1.6
    });
  }

  update(dt, player) {
    if (!this.active || this.gameOver) return;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnEnemy(player);
      this.spawnTimer = 2.8;
    }

    if (this.damageCooldown > 0) this.damageCooldown -= dt;

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.mesh.position.addScaledVector(p.vel, dt);
      p.life -= dt;
      let hit = false;

      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        const dx = p.mesh.position.x - e.x;
        const dy = p.mesh.position.y - (e.y + 0.7);
        const dz = p.mesh.position.z - e.z;
        if (dx * dx + dy * dy + dz * dz < 0.95) {
          e.hp -= 1;
          hit = true;
          // Knockback
          e.x += p.vel.x * 0.04;
          e.z += p.vel.z * 0.04;
          if (e.hp <= 0) {
            this.scene.remove(e.mesh);
            this.enemies.splice(j, 1);
            this.score += 1;
            this.emitStats();
          }
          break;
        }
      }

      if (hit || p.life <= 0) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Update enemies
    for (const e of this.enemies) {
      const dx = player.x - e.x;
      const dz = player.z - e.z;
      const dist = Math.hypot(dx, dz) || 1;
      if (dist > 0.95) {
        e.x += (dx / dist) * e.speed * dt;
        e.z += (dz / dist) * e.speed * dt;
      } else if (this.damageCooldown <= 0 && Math.abs(player.y - e.y) < 1.5) {
        this.hp = Math.max(0, this.hp - 12);
        this.damageCooldown = 0.9;
        if (this.hp <= 0) this.gameOver = true;
        this.emitStats();
      }
      e.hop += dt * 7;
      e.mesh.position.set(e.x, Math.abs(Math.sin(e.hop)) * 0.25, e.z);
      e.mesh.rotation.y = Math.atan2(dx, dz);
    }
  }
}
