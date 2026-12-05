export interface Diet {
  dayDiets: Record<string, Recipe[]>[];
}

export interface Period {
  id: string;
  title: string;
  diets: Diet;
}

export interface RecipeShort {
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
}

export interface Recipe extends RecipeShort {
  instruction: string;
  ingredients: Ingredient[];
  tags: Tag[];
}

export interface Tag {
    id: number;
    title: string;
}

export interface Ingredient {
    id: number;
    title: string;
    measure: string;
}

