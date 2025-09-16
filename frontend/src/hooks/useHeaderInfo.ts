import { useEffect, useState } from "react";
import type { HeaderInfo } from "../utils/headerInfo";
import { getHeaderInfo , HEADERINFO_EVENT} from "../utils/headerInfo";


export function useHeaderInfo(){

    const [data, setData] = useState<HeaderInfo | null>(() => getHeaderInfo());

    useEffect(() => {
        const onStorage = (e : StorageEvent) => {
            if(e.key === "headerInfo" || e.key === "role"){
                setData(getHeaderInfo());
            }
        };

 const onLocal = () => setData(getHeaderInfo());

    window.addEventListener("storage", onStorage);
    window.addEventListener(HEADERINFO_EVENT, onLocal as EventListener);

    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(HEADERINFO_EVENT, onLocal as EventListener);
    };
  }, []);

  return data;
}