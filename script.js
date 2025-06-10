import * as THREE from 'three';

// Audio setup
let bgMusic;
let audioInitialized = false;

// Initialize Three.js scene with retro shader effects
class ShaderBackground {
  constructor() {
    this.canvas = document.getElementById('shaderCanvas');
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.initThree();
    this.addEventListeners();
    this.animate();
  }

  initThree() {
    // Create scene, camera, and renderer
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true
    });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(window.devicePixelRatio);

    // Create shader material for retro grid effect
    this.time = 0;
    this.shaderMaterial = new THREE.ShaderMaterial({
      uniforms: {
        u_time: { value: this.time },
        u_resolution: { value: new THREE.Vector2(this.width, this.height) },
        u_mouse: { value: new THREE.Vector2(0, 0) }
      },
      vertexShader: `
        void main() {
          gl_Position = vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float u_time;
        uniform vec2 u_resolution;
        uniform vec2 u_mouse;

        #define PI 3.14159265359

        // Function to create a grid
        float grid(vec2 uv, float size) {
          vec2 grid = fract(uv * size);
          return (step(0.98, grid.x) + step(0.98, grid.y)) * 0.5;
        }
        
        // Function for creating a retro sun effect
        float sun(vec2 uv, vec2 position, float size) {
          float dist = length(uv - position);
          float sun = smoothstep(size, size * 0.8, dist);
          return sun;
        }

        void main() {
          // Normalized coordinates
          vec2 uv = gl_FragCoord.xy / u_resolution.xy;
          uv.x *= u_resolution.x / u_resolution.y;
          vec2 center = vec2(u_resolution.x / u_resolution.y * 0.5, 0.5);
          
          // Background gradient
          vec3 bg = mix(
            vec3(0.1, 0.0, 0.3),  // Dark purple at bottom
            vec3(0.0, 0.2, 0.4),   // Blue at top
            uv.y
          );
          
          // Moving grid
          float gridY = uv.y + sin(uv.x * 5.0 + u_time * 0.2) * 0.05;
          vec2 gridUV = vec2(uv.x, gridY);
          gridUV.y -= u_time * 0.1;
          float gridPattern = grid(gridUV, 20.0) * 0.4;
          
          // Sun effect
          float sunEffect = sun(uv, center + vec2(0.0, 0.1), 0.3);
          vec3 sunColor = mix(
            vec3(1.0, 0.4, 0.1),  // Orange
            vec3(1.0, 0.1, 0.5),  // Pink
            0.5 + 0.5 * sin(u_time * 0.3)
          );
          
          // Horizon line with glow
          float horizon = smoothstep(0.5 + sin(uv.x * 4.0) * 0.02, 0.48, uv.y) * 0.4;
          
          // Combine effects
          vec3 finalColor = bg;
          finalColor += gridPattern * vec3(0.0, 1.0, 1.0);  // Cyan grid
          finalColor += sunEffect * sunColor;
          finalColor += horizon * vec3(0.0, 1.0, 1.0);  // Cyan horizon
          
          // Add some noise
          float noise = fract(sin(dot(uv, vec2(12.9898, 78.233)) * u_time * 0.01) * 43758.5453);
          finalColor += noise * 0.02;
          
          // Vignette effect
          float vignette = 1.0 - smoothstep(0.5, 1.5, length(uv - center) * 1.5);
          finalColor *= vignette;
          
          gl_FragColor = vec4(finalColor, 1.0);
        }
      `
    });

    // Create a full-screen quad
    const geometry = new THREE.PlaneGeometry(2, 2);
    this.quad = new THREE.Mesh(geometry, this.shaderMaterial);
    this.scene.add(this.quad);
  }

  addEventListeners() {
    window.addEventListener('resize', this.onResize.bind(this));
    window.addEventListener('mousemove', this.onMouseMove.bind(this));
    document.addEventListener('click', this.initAudio.bind(this));
    document.addEventListener('keydown', this.handleKeydown.bind(this));
    
    // Add click listeners to menu options
    const options = document.querySelectorAll('.option');
    options.forEach((option, index) => {
      option.addEventListener('click', () => {
        this.selectOption(index);
      });
    });
  }

  initAudio() {
    if (audioInitialized) return;
    
    bgMusic = new Audio('assets/sounds/retro-title-theme.wav');
    bgMusic.loop = true;
    bgMusic.volume = 0.7;
    bgMusic.play();
    
    audioInitialized = true;
  }

  onResize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.renderer.setSize(this.width, this.height);
    this.shaderMaterial.uniforms.u_resolution.value.set(this.width, this.height);
  }

  onMouseMove(event) {
    this.shaderMaterial.uniforms.u_mouse.value.set(
      event.clientX / this.width,
      1 - event.clientY / this.height
    );
  }

  handleKeydown(event) {
    const options = document.querySelectorAll('.option');
    const currentIndex = Array.from(options).findIndex(opt => opt.classList.contains('selected'));
    
    if (event.key === 'ArrowUp' || event.key === 'w') {
      const newIndex = (currentIndex - 1 + options.length) % options.length;
      this.selectOption(newIndex);
    } else if (event.key === 'ArrowDown' || event.key === 's') {
      const newIndex = (currentIndex + 1) % options.length;
      this.selectOption(newIndex);
    } else if (event.key === 'Enter' || event.key === ' ') {
      this.activateSelectedOption();
    }
  }

  selectOption(index) {
    const options = document.querySelectorAll('.option');
    options.forEach((opt, i) => {
      if (i === index) {
        opt.classList.add('selected');
      } else {
        opt.classList.remove('selected');
      }
    });
    
    // Play selection sound effect
    const selectSound = new Audio('assets/sounds/select.wav');
    selectSound.volume = 0.5;
    selectSound.play();
  }

  activateSelectedOption() {
    const selectedOption = document.querySelector('.option.selected');
    if (selectedOption) {
      // Play activation sound effect
      const activateSound = new Audio('assets/sounds/activate.wav');
      activateSound.volume = 0.5;
      activateSound.play();
      
      // Flash the selected option
      selectedOption.style.animation = 'none';
      setTimeout(() => {
        selectedOption.style.animation = 'titlePulse 0.5s 3';
      }, 10);
      
      // Here you would normally transition to the selected option's screen
      console.log('Selected:', selectedOption.textContent);
    }
  }

  animate() {
    requestAnimationFrame(this.animate.bind(this));
    this.time += 0.01;
    this.shaderMaterial.uniforms.u_time.value = this.time;
    this.renderer.render(this.scene, this.camera);
  }
}

// Initialize after the DOM has loaded
window.addEventListener('DOMContentLoaded', () => {
  const shaderBackground = new ShaderBackground();
});