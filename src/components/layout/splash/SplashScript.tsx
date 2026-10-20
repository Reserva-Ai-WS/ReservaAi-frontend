import { SPLASH_STORAGE_KEY } from "./constants";

export function SplashScript() {
    const code = `try{if(sessionStorage.getItem(${JSON.stringify(
        SPLASH_STORAGE_KEY,
    )})==="1")document.documentElement.dataset.splash="seen"}catch(e){}`;
    return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
