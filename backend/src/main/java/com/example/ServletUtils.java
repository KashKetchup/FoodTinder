package com.example;

import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Base64;
import java.util.Locale;
import java.util.stream.Collectors;

import org.apache.commons.lang3.StringUtils;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import tinderBack.Diet;
import tinderBack.FoodTag;
import tinderBack.Ingredient;
import tinderBack.Recipe;
import tinderBack.Period;

public class ServletUtils {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final Base64.Encoder BASE64_URL_ENCODER = Base64.getUrlEncoder().withoutPadding();


	public static String convertTagToJSON(FoodTag tag) {
		return String.format(
				"{\"id\": %d" +
				", \"title\": \"%s\"}", 
				tag.id(), tag.name());
	}
	
	public static String convertIngredientToJSON(Ingredient ingredient) {
		return String.format(
				"{\"id\": %d" +
				", \"title\": \"%s\"" +
				", \"amount\": %d" +
				", \"measure\": \"%s\"}", 
				ingredient.id(), ingredient.name(), 
				ingredient.amount(), ingredient.measure());
	}
	
	public static String convertRecipeToJSON(Recipe recipe) {
		return String.format(Locale.US,
                "{\"id\": %d" + 
                ", \"title\": \"%s\"" + 
                ", \"description\": \"%s\"" + 
                ", \"instruction\": \"%s\"" +
                ", \"image_url\": \"%s\"" +
                ", \"cookingTime\": %d" +
                ", \"rate\": %d" +
                ", \"calories\": %f" +
                ", \"proteins\": %f" +
                ", \"fats\": %f" +
                ", \"carbs\": %f" +
                ", \"difficulty\": %d" +
                ", \"favorite\": %b" + 
                ", \"ingredients\": %s" +
                ", \"tags\": %s}",
                recipe.recipeId(), recipe.name(),
                recipe.description(), recipe.instruction(),
                recipe.imagePath(), recipe.cookingTime(), 
                recipe.rate(), recipe.calories(), 
                recipe.proteins(), recipe.fats(), 
                recipe.carbs(), recipe.difficulty(),
                recipe.favorite(),
                StringUtils.join(
                		'[', 
                		recipe.ingredients().stream().map(
                				ingredient -> convertIngredientToJSON(ingredient))
                			.collect(Collectors.joining(", ")), 
                		']'),
                StringUtils.join(
                		'[', 
                		recipe.tags().stream().map(
                				tag -> convertTagToJSON(tag))
                			.collect(Collectors.joining(", ")), 
                		']')
                );
	}
	
	public static String convertDietToJSON(Diet diet) {
		return StringUtils.join(
				'{', 
				diet.dayDiets().entrySet().stream().map(
						dayDiet -> String.format("\"%s\": %s", 
								dayDiet.getKey(), 
								StringUtils.join(
										'[', 
										dayDiet.getValue().stream().map(
												recipe -> convertRecipeToJSON(recipe)
											).collect(Collectors.joining(", ")), 
										']')
								)
						).collect(Collectors.joining(", ")), 
				'}');
	}
	
	public static String convertPeriodToJSON(Period period) {
		return String.format(
				"{\"id\": \"%s\"" +
				", \"title\": \"%s\"" +
				", \"diet\": %s}", 
				period.id(), period.name(),
				"{\"dayDiets\": %s}".formatted(
					StringUtils.join(
							'[', 
							Arrays.stream(period.diet()).map(
									diet -> convertDietToJSON(diet))
								.collect(Collectors.joining(", ")), 
							']')
				));
	}
	
    // public static String getCookie(String cookieName, Cookie[] cookies) {
    //     if (cookies != null) {
    //         for (Cookie cookie : cookies) {
    //             if (cookieName.equals(cookie.getName())) {
    //                 return cookie.getValue();
    //             }
    //         }
    //     }
    //     return null;
    // }

    public static String getToken(HttpServletRequest req) {
        Cookie[] cookies = req.getCookies();
        if (cookies != null) {
            for (Cookie cookie : cookies) {
                if ("token".equals(cookie.getName())) {
                    return cookie.getValue();
                }
            }
        }
        return "";
    }

    public static String freeTokenForEveryone() {
        byte[] randomBytes = new byte[32];
        SECURE_RANDOM.nextBytes(randomBytes);
        return BASE64_URL_ENCODER.encodeToString(randomBytes);
    }
}
