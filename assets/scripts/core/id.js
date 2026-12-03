// crypto.randomUUID есть только по https и на localhost, а getRandomValues — везде
export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
