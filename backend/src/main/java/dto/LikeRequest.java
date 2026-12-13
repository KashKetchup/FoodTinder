package dto;

public record LikeRequest (int recipeId, int operation) {
    // 0 - like, 1 - dislike
}
