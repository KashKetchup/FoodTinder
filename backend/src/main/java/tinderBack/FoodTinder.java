package tinderBack;

import java.util.Set;
import java.io.UnsupportedEncodingException;
import java.math.BigInteger;
import java.security.MessageDigest;
import java.util.HashSet;
import java.util.List;
import database.*;

import java.security.NoSuchAlgorithmException;


public class FoodTinder {

    private static final long OFFSET_MILLIS = 60 * 60 * 1000;
    private final DatabaseService m_dbService;
    private final ChallengePool m_challengePool;

    public FoodTinder(DatabaseService dbService, ChallengePool pool) {
        m_challengePool = pool;
        m_dbService = dbService;
    }

    public List<Ingredient> getAllIngredients() throws FTException {
        try {
            return m_dbService.getAllIngredients();
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
        
    }

    public List<FoodTag> getAllTags() throws FTException {
        try {
            return m_dbService.getAllTags();
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
    }



    public List<Recipe> findRecomendRecipes (
        Set<Integer> includedTags, Set<Integer> excludedTags,
        Set<Integer> includedIngr, Set<Integer> excludedIngr) throws FTException {
        try {
            return m_dbService.getRecipesByTags
            (
                5, 
                includedTags, excludedTags, 
                includedIngr, excludedIngr
            );
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }  
    }
    
    public List<Diet> findRecomendDiets(
    		int daysCount,
            Set<Integer> includedTags, Set<Integer> excludedTags,
            Set<Integer> includedIngr, Set<Integer> excludedIngr) throws FTException {
        try {
        	List<Recipe> breakfasts = m_dbService.getBreakfasts(daysCount, 
        			includedTags, excludedTags, includedIngr, excludedIngr);
        	List<Recipe> lunches = m_dbService.getLunches(daysCount, 
        			includedTags, excludedTags, includedIngr, excludedIngr);
        	List<Recipe> dinners = m_dbService.getDinners(daysCount, 
        			includedTags, excludedTags, includedIngr, excludedIngr);
        	Set<Diet> diets = new HashSet<Diet>();
base:      	for (Recipe breakfast : breakfasts) {
        		for (Recipe lunch : lunches) {
        			for (Recipe dinner : dinners) {
                		diets.add(new Diet(0, "", breakfast, lunch, dinner));
                		if (diets.size() == daysCount) {
                			break base;
                		}
                	}
            	}
        	}
        	if (diets.size() == daysCount) {
        		return diets.stream().toList();
        	}
        	return List.of();
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }  
    }


    public Recipe getRecipe(int id) throws FTException {
        try {
            return m_dbService.getRecipe(id);

            //DBException
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
    }
    
    public Diet getDiet(int id) throws FTException {
        try {
            return m_dbService.getDiet(id);
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
    }

   


//=========================================<Login and Register>======================================

    public String getSalt() throws FTException {
        return "abracadabra";
        // try {
        //     //return m_dbService.getSalt();
            
        // } catch (DBException dbe) {
        //     throw new FTException(dbe.getMessage());
        // }
    }

    public String getChallenge() {
        return m_challengePool.getChallenge();
    }

    public int addUserQuery(String login, String password) throws FTException {
        return 0;
        //try {
            // if (m_dbService.checkUserExistence(login) != null) {
            //     return 0;
            // } else {
            //     m_dbService.addUser(login, password);  
            //     return 1; 
            // }
            
        // } catch (DBException dbe) {
        //     throw new FTException(dbe.getMessage());
        // }
        //System.out.println(login + ' ' + password);
    }

     public Profile getProfile(String token) throws FTException {
        try {
            String login = m_dbService.checkToken(token);
            if (login != null) {
                Profile profile = m_dbService.getProfile(login);
                return profile;
            } else {
                return null;
            }
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
    }
    
    public boolean checkPass(String login, String h_password, 
        String s_challenge, String c_challenge) 
        throws FTException, NoSuchAlgorithmException, UnsupportedEncodingException {
        try {
            if (m_challengePool.checkChallenge(s_challenge)) {

                String s_password = getPassByLogin(login) + c_challenge + s_challenge;
                        
                MessageDigest messageDigest = MessageDigest.getInstance("SHA-256");
                byte[] server_hash = messageDigest.digest(s_password.getBytes("UTF-8"));

                String hex_hash = String.format("%064x", new BigInteger(1, server_hash));
                        //Можем хранить как Хекс или как массив байт, и сравнивать тоже
                if (hex_hash.equals(h_password)) {
                    addToken(hex_hash, login, System.currentTimeMillis());
                    return true;
                } else {
                    return false;
                }
            }
            return false;
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
    }

    private String getPassByLogin(String login) throws DBException {
        //return m_dbService.getPassByLogin(login);
        return "something";
    }

    private void addToken(String token, String login, long currentTime) throws DBException {
        //m_dbService.addToken(token, login, currentTime + OFFSET_MILLIS);
    }

    public boolean updateProfile(String token, Profile updateProfile) throws FTException {
        try {
            String login = m_dbService.checkToken(token);
            if (login != null) {
                m_dbService.updateProfile(login, updateProfile);
                return true;
            } else {
                return false;
            }
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
    }

    public List<Recipe> getFavorite(String token) throws FTException, TokenAccessException {
        try {
            String login = m_dbService.checkToken(token);
            if (login == null) {
                throw new TokenAccessException("Uncorrect token");
            }
            List<Recipe> favoriteRecipes = m_dbService.getFavorites(login);
            return favoriteRecipes;
        
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
    }

    public boolean likeRecipe(String token, int recipeId) 
    throws FTException, TokenAccessException {
        try {
            String login = m_dbService.checkToken(token);
            if (login == null) {
                throw new TokenAccessException("Uncorrect token");
            }
            m_dbService.addFavoriteRecipe(login, recipeId);
            return true;
        } catch (DBException dbe) {
            return false;
        }
    }

    public boolean unlikeRecipe(String token, int recipeId) 
    throws FTException, TokenAccessException {
        try {
            String login = m_dbService.checkToken(token);
            if (login == null) {
                throw new TokenAccessException("Uncorrect token");
            }
            m_dbService.removeFavoriteRecipe(login, recipeId);
            return true;
        } catch (DBException dbe) {
            return false;
        }
    }

    public boolean temperRecipe(String token, int recipeId) 
    throws FTException, TokenAccessException {
        try {
            String login = m_dbService.checkToken(token);
            if (login == null) {
                throw new TokenAccessException("Uncorrect token");
            }
            m_dbService.addTemperRecipe(login, recipeId);
            return true;
        } catch (DBException dbe) {
            return false;
        }
    }

    public boolean untemperRecipes(String token) 
    throws FTException, TokenAccessException {
        try {
            String login = m_dbService.checkToken(token);
            if (login == null) {
                throw new TokenAccessException("Uncorrect token");
            }
            m_dbService.untemperRecipes(login);
            return true;
        } catch (DBException dbe) {
            return false;
        }
    }
    
}