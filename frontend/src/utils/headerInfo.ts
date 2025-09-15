export type UserRole = "INFLUENCER" | "ADVERTISER";

export interface HeaderInfo {
    role : UserRole;
    displayName : string;
    avatarUrl : string | null;

}

export function setHeaderInfo(info:HeaderInfo){
    localStorage.setItem("role" , info.role);
    localStorage.setItem("headerInfo", JSON.stringify(info));
}

export function clearHeaderInfo(){
    localStorage.removeItem("role");
    localStorage.removeItem("headerInfo");
}