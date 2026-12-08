package dto;

public record ImageRequest(int primalFolder, int groupId, int imageId) {
    //primalFolder - В какой основной папке: 1 - рецепты, 2 - другое
    //groupId - для рецептов - id рецепта
    //imageId - номер фото
}
