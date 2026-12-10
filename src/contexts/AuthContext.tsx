import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, GameType } from '../types';

interface AuthContextData {
  user: User | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (data: Omit<User, 'id'>) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (updated: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

const SESSION_KEY = '@ReadyUp:session';
const USERS_DB_KEY = '@ReadyUp:users';

// Usuário padrão pré-cadastrado para facilitar testes e avaliação no README
const DEFAULT_USER: User = {
  id: 'user-demo-1',
  name: 'Jogador Teste',
  email: 'teste@readyup.com',
  password: '123456',
  gamerTag: 'ReadyPlayer#BR1',
  favoriteGame: 'Valorant',
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStoredSession();
  }, []);

  async function loadStoredSession() {
    try {
      // Garante que o usuário de teste sempre exista no banco local
      const usersJson = await AsyncStorage.getItem(USERS_DB_KEY);
      if (!usersJson) {
        await AsyncStorage.setItem(USERS_DB_KEY, JSON.stringify([DEFAULT_USER]));
      }

      const storedUser = await AsyncStorage.getItem(SESSION_KEY);
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error('Erro ao carregar sessão:', error);
    } finally {
      setIsLoading(false);
    }
  }

  async function signIn(email: string, password: string) {
    const usersJson = await AsyncStorage.getItem(USERS_DB_KEY);
    const users: User[] = usersJson ? JSON.parse(usersJson) : [DEFAULT_USER];

    const foundUser = users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    );

    if (!foundUser) {
      throw new Error('E-mail ou senha inválidos.');
    }

    const { password: _, ...safeUser } = foundUser;
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
    setUser(safeUser);
  }

  async function signUp(data: Omit<User, 'id'>) {
    const usersJson = await AsyncStorage.getItem(USERS_DB_KEY);
    const users: User[] = usersJson ? JSON.parse(usersJson) : [DEFAULT_USER];

    const exists = users.some((u) => u.email.toLowerCase() === data.email.trim().toLowerCase());
    if (exists) {
      throw new Error('Este e-mail já está cadastrado.');
    }

    const newUser: User = {
      ...data,
      id: `user-${Date.now()}`,
      email: data.email.trim().toLowerCase(),
    };

    const updatedUsers = [...users, newUser];
    await AsyncStorage.setItem(USERS_DB_KEY, JSON.stringify(updatedUsers));

    const { password: _, ...safeUser } = newUser;
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
    setUser(safeUser);
  }

  async function signOut() {
    await AsyncStorage.removeItem(SESSION_KEY);
    setUser(null);
  }

  async function updateProfile(updated: Partial<User>) {
    if (!user) return;
    const updatedUser = { ...user, ...updated };
    setUser(updatedUser);
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(updatedUser));

    const usersJson = await AsyncStorage.getItem(USERS_DB_KEY);
    if (usersJson) {
      const users: User[] = JSON.parse(usersJson);
      const nextUsers = users.map((u) => (u.id === user.id ? { ...u, ...updated } : u));
      await AsyncStorage.setItem(USERS_DB_KEY, JSON.stringify(nextUsers));
    }
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, signIn, signUp, signOut, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);