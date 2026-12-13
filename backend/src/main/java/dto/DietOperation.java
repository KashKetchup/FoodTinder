package dto;

public record DietOperation(int dietId, String dietName, 
		int daysCount, String mealsNames, boolean isDelete) {}
