import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  getDocs,
} from 'firebase/firestore';
import { db } from './firebase';
import { Budget, BudgetCategory } from '@/types/budget';

const BUDGETS_COLLECTION = 'budgets';

export const budgetService = {
  async getBudgets(userId: string): Promise<Budget[]> {
    const q = query(
      collection(db, BUDGETS_COLLECTION),
      where('userId', '==', userId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({
      id: d.id,
      ...d.data(),
    })) as Budget[];
  },

  async upsertBudget(
    userId: string,
    category: BudgetCategory,
    amount: number,
    alertThreshold = 80
  ): Promise<void> {
    const existing = await this.getBudgets(userId);
    const match = existing.find((b) => b.category === category);

    if (match) {
      await updateDoc(doc(db, BUDGETS_COLLECTION, match.id), {
        amount,
        alertThreshold,
      });
    } else {
      await addDoc(collection(db, BUDGETS_COLLECTION), {
        userId,
        category,
        amount,
        period: 'monthly',
        alertThreshold,
      });
    }
  },

  async deleteBudget(id: string): Promise<void> {
    await deleteDoc(doc(db, BUDGETS_COLLECTION, id));
  },
};
