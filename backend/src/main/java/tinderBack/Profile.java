package tinderBack;

import java.util.Set;

public record Profile(String name, String birthday, 
    int gender, int height, int weight, String email, 
    Set<FoodTag>excTags, Set<FoodTag> excIngs,
    Set<FoodTag>incTags, Set<FoodTag> incIngs) {}
