import argon2 from 'argon2';

export const hashPassword = async (plainPassword) => argon2.hash(plainPassword);

export const verifyPassword = async (plainPassword, passwordHash) => argon2.verify(passwordHash, plainPassword);
