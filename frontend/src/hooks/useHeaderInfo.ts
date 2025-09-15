import { useEffect, useState } from "react";
import type { HeaderInfo } from "../utils/headerInfo";

export function useHeaderInfo(){

    const [data, setData] = useState<HeaderInfo | null>(null);

    useEffect(() => {
        const raw = localStorage.getItem('headerInfo');
        if(!raw) return;
        try{
            setData(JSON.parse(raw));
        } catch{
            setData(null);
        }
    },[]);

    return data;

}