import { collection } from 'firebase/firestore'
import { db } from './config'

export const usersCol    = collection(db, 'users')
export const requestsCol = collection(db, 'requests')