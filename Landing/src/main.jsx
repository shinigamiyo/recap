import {hydrateRoot, createRoot} from 'react-dom/client';
import App from './App';
import './forma/base.css';
import './studio.css';
const root = document.getElementById("root");
const app = <App/>;
if(root.firstElementChild) hydrateRoot(root,app);
else createRoot(root).render(app);
