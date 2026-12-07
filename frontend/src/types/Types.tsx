export interface Profile {
  name: string;
  birthday: string;
  sex: boolean;
  height: number;
  weight: number;
  email: string;
}

export interface Diet {
  dayDiets: Record<string, Recipe[]>[];
}

export interface Period {
  id: string;
  title: string;
  diet: Diet;
}

export interface Recipe {
  id: number;
  title: string;
  description: string;
  imageUrl: string;
  cookingTime: number;
  rate: number;
  calories: number;
  proteins: number;
  fats: number;
  carbs: number;
  difficulty: number;
  instruction: string;
  ingredients: Ingredient[];
  tags: Tag[];
  favorite: boolean;
}

export interface Tag {
    id: number;
    title: string;
}

export interface Ingredient {
    id: number;
    title: string;
    amount: number;
    measure: string;
}

