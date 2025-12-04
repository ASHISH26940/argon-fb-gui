use serde::{Serialize,Deserialize};
use std::collections::HashMap;

#[derive(Serialize,Deserialize,Debug,Clone)]
pub struct QueryResult{
    pub columns:Vec<String>,
    pub rows:Vec<HashMap<String,String>>,
    pub rows_affected:u64,
}

impl QueryResult{
    pub fn empty()->Self{
        Self { 
            columns: vec![],
            rows: vec![],
            rows_affected: 0
        }
    }
}
