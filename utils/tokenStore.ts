import { User } from "@/types/user";

let authToken: string | null = null;
let authUser: User | null = null

export const getStoredToken = (): string | null => {
  if (typeof window === 'undefined') {
    return authToken;
  }

  return authToken ?? window.localStorage.getItem('token');
};

export const setStoredToken = (token: string | null) => {
  authToken = token;

  if (typeof window === 'undefined') {
    return;
  }

  if (token) {
    window.localStorage.setItem('token', token);
  } else {
    window.localStorage.removeItem('token');
  }
};

export const getStoredUser = (): User | null => {
  if (typeof window === 'undefined') {
    return authUser;
  }
  let strauthUser = window.localStorage.getItem('authUser');
  console.log("Auth Return" + strauthUser )
  return authUser ?? JSON.parse(strauthUser);
};

export const setStoredUser = (user: User | null) => {
  authUser = user;

  if (typeof window === 'undefined') {
    return;
  }

  if (authUser) {
    window.localStorage.setItem('authUser', JSON.stringify(authUser));
    console.log("Added Auth");
  } else {
    window.localStorage.removeItem('authUser');
  }
}