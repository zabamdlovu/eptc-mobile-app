// loginUtils.ts
import * as SecureStore from 'expo-secure-store';

export async function saveItem(key: string, value: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, value);
  } catch (err) {
    console.error(`[saveItem] failed to save ${key}`, err);
  }
}

export async function getItem(key: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key);
  } catch (err) {
    console.error(`[getItem] failed to read ${key}`, err);
    return null;
  }
}

export async function deleteItem(key: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch (err) {
    console.error(`[deleteItem] failed to delete ${key}`, err);
  }
}
