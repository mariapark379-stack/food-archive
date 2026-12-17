// 시작점: 3D 라이브러리와 data/ 폴더를 불러온 뒤 장면을 시작합니다.
// file:// 로 열면 브라우저가 data/ 파일 읽기를 막습니다 → 로컬 서버(Live Server, python -m http.server)로 여세요.
import { loadData } from './data.js?v=20261218a';
import { startApp } from './app.js?v=20261218b';

const loading = document.getElementById('loading');
try {
  const [T, { RoundedBoxGeometry }, D] = await Promise.all([
    import('three'),
    import('three/addons/geometries/RoundedBoxGeometry.js'),
    loadData(),
  ]);
  loading.hidden = true;
  startApp(T, RoundedBoxGeometry, D);
} catch (e) {
  console.error(e);
  loading.textContent = location.protocol === 'file:'
    ? '파일을 직접 열면 데이터를 읽을 수 없습니다. 로컬 서버로 열어 주세요 (README 참고).'
    : '3D 화면을 열 수 없습니다. 인터넷 연결과 WebGL 지원을 확인해 주세요.';
}
