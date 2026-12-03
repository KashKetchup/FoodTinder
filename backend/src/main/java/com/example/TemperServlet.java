package com.example;

import java.io.IOException;
import java.io.PrintWriter;

import com.fasterxml.jackson.databind.ObjectMapper;

import dto.RecipeIdRequest;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tinderBack.FTException;
import tinderBack.TokenAccessException;
import tomcatIntegration.FTServlet;

public class TemperServlet extends FTServlet {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override 
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {

        PrintWriter out = resp.getWriter();

        try {
            RecipeIdRequest temperRequest = objectMapper.readValue(req.getInputStream(), 
                RecipeIdRequest.class);
            String token = temperRequest.token();
            int recipeId = temperRequest.recipeId();
            if (recipeId >= 0) {
            
                boolean result = foodTinder.temperRecipe(token, recipeId);
                if (result) {
                    out.print("{\"state_flag\": \"1\", \"access_flag\": \"1\", \"temper_flag\": \"1\"}");
                } else {
                    out.print("{\"state_flag\": \"1\", \"access_flag\": \"1\", \"temper_flag\": \"0\"}");
                }
                
            } else {
                throw new IllegalArgumentException("Recipe id less than 0");
            }
            
            
        } catch (FTException fte) {
            System.out.println("\nTemperServlet: Error while accessing to FoodTinder:\n" 
                + fte.getMessage());
            out.print("{\"state_flag\": \"0\"}");
            out.flush();
        } catch (IllegalArgumentException iae) {
            System.out.println("\nTemperServlet: Incorrect recipe id:\n" 
                + iae.getMessage());
            out.print("{\"state_flag\": \"0\"}");
            out.flush();
        } catch (TokenAccessException tae) {
            out.print("{\"state_flag\": \"1\", \"access_flag\": \"0\"}");
        } finally {
            out.close();
        }
        

    }
}
