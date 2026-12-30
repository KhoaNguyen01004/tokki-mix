// Gói đúng phần three.js cần dùng: npx esbuild tools/three-entry.js --bundle --minify --format=esm --outfile=vendor/three.js
export {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Object3D, Vector2, Vector3, Quaternion, Euler, Color, Matrix4, Plane, Raycaster,
  AnimationMixer, LoopOnce, LoopRepeat, DirectionalLight, HemisphereLight, PointLight, PMREMGenerator, NeutralToneMapping, PCFShadowMap,
  PlaneGeometry, SphereGeometry, BoxGeometry, ShadowMaterial, MeshBasicMaterial, MeshStandardMaterial, MathUtils, Sprite, SpriteMaterial, CanvasTexture, Sphere, Box3,
  BufferGeometry, BufferAttribute, LatheGeometry, TubeGeometry, CatmullRomCurve3, CapsuleGeometry, CylinderGeometry, CircleGeometry, MeshPhysicalMaterial, TextureLoader, DoubleSide, RepeatWrapping, ACESFilmicToneMapping, PCFSoftShadowMap, DynamicDrawUsage, SpotLight, Clock,
} from 'three';
export { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
export { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
export { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
