import {renderToString} from 'react-dom/server';
import App from './App';
export {App};
export function render(){return renderToString(<App/>);}
