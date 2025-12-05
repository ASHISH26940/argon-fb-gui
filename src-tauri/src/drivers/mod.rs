use async_trait::async_trait;
use crate::models::result::QueryResult;

pub mod postgres;
pub mod redis;
pub mod mongo;

#[async_trait]
pub trait DatabaseDriver:Send+Sync{
    async fn connect(&mut self,connection_string:&str)->Result<(),String>;
    async fn disconnect(&mut self)->Result<(),String>;
    async fn execute(&self,query:&str)->Result<QueryResult,String>;
    async fn get_tables(&self)->Result<Vec<String>,String>;
}