package com.example;

import java.io.IOException;
import java.io.PrintWriter;

import com.fasterxml.jackson.databind.ObjectMapper;

import dto.RecipeIdRequest;
import dto.TokenRequest;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tinderBack.FTException;
import tinderBack.TokenAccessException;
import tomcatIntegration.FTServlet;

public class UntemperServlet extends FTServlet {
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override 
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {

        PrintWriter out = resp.getWriter();

        try {
            String token = objectMapper.readValue(req.getInputStream(), 
                TokenRequest.class).token();
            
            boolean result = foodTinder.untemperRecipes(token);
            if (result) {
                out.print("{\"state_flag\": \"1\", \"access_flag\": \"1\", \"temper_flag\": \"1\"}");
            } else {
                out.print("{\"state_flag\": \"1\", \"access_flag\": \"1\", \"temper_flag\": \"0\"}");
            }
                
            
            
        } catch (FTException fte) {
            System.out.println("\nTemperServlet: Error while accessing to FoodTinder:\n" 
                + fte.getMessage());
            out.print("{\"state_flag\": \"0\"}");
            out.flush();
        } catch (TokenAccessException tae) {
            out.print("{\"state_flag\": \"1\", \"access_flag\": \"0\"}");
        } finally {
            out.close();
        }
        

    }
    
}
